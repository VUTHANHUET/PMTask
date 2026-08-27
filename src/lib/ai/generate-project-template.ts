import mammoth from "mammoth";
import { GoogleGenAI } from "@google/genai";
import { createAdminClient } from "@/lib/supabase/admin";
import { DEPARTMENTS } from "@/lib/constants/departments";

export interface GeneratedTaskItem {
  title: string;
  description?: string;
  defaultDepartment?: string;
  requiresApproval?: boolean;
}

export interface GeneratedPhaseItem {
  name: string;
  description?: string;
  tasks: GeneratedTaskItem[];
}

export interface GeneratedProjectTemplate {
  name: string;
  description: string;
  phases: GeneratedPhaseItem[];
}

/**
 * Trích xuất text thô từ Buffer file Word (.docx) hoặc Text (.txt)
 */
export async function extractTextFromFileBuffer(
  buffer: Buffer,
  fileName: string,
): Promise<string> {
  const isDocx =
    fileName.toLowerCase().endsWith(".docx") ||
    fileName.toLowerCase().endsWith(".doc");

  if (isDocx) {
    const result = await mammoth.extractRawText({ buffer });
    return result.value;
  }

  // Fallback text/plain
  return buffer.toString("utf-8");
}

/**
 * Gọi AI để phân tích nội dung file và tạo cấu trúc Giai đoạn & Đầu việc chuẩn
 */
export async function generateProjectTemplateWithAi(
  rawText: string,
): Promise<GeneratedProjectTemplate | { error: string }> {
  if (!rawText || rawText.trim().length === 0) {
    return { error: "Không tìm thấy nội dung văn bản trong file tải lên." };
  }

  const supabase = createAdminClient();

  // Đọc API key
  const { data: geminiRow } = await supabase
    .from("app_settings")
    .select("value")
    .eq("key", "gemini_api_key")
    .single();

  const geminiKey = geminiRow?.value;
  if (!geminiKey) {
    return {
      error: "Chưa cấu hình API key AI. Vào Cài đặt → Tích hợp AI để thêm key Google Gemini.",
    };
  }

  const prompt = `Bạn là chuyên gia Quản lý Dự án cao cấp tại Tập đoàn Công nghiệp - Viễn thông Quân đội (Viettel).
Nhiệm vụ của bạn là PHÂN TÍCH VĂN BẢN KẾ HOẠCH / PHỤ LỤC CÔNG VIỆC DỰ ÁN VÀ BÓC TÁCH THÀNH CẤU TRÚC TEMPLATE QUY TRÌNH CHUẨN.

DANH MỤC PHÒNG BAN CHUẨN TRONG HỆ THỐNG:
${JSON.stringify(DEPARTMENTS, null, 2)}

QUY TẮC BÓC TÁCH BẮT BUỘC:
1. Xác định các Giai đoạn lớn (Phases):
   - Thường được đánh số La Mã (I, II, III,...) hoặc các tiêu đề mục lớn (vd: Khảo sát & thiết kế, Chuẩn bị điều kiện đảm bảo, Triển khai lắp đặt hạ tầng, Cấu hình tích hợp, Nghiệm thu ATP, Bàn giao VHKT, Đổ tải dịch vụ,...).
   - Tên giai đoạn phải ngắn gọn, rõ ràng, bắt đầu bằng "Giai đoạn X: [Tên giai đoạn]".
2. Xác định các Đầu việc con (Tasks) thuộc từng Giai đoạn:
   - Thường được đánh số thứ tự (1, 2, 3,...).
   - "title": Tên đầu việc súc tích, chuyên nghiệp.
   - "description": Mô tả chi tiết các bước, phạm vi hoặc đơn vị phối hợp nếu có trong tài liệu.
   - "defaultDepartment": Tự động ánh xạ đơn vị chủ trì trong tài liệu (vd: P.CNTT -> "PM Viettel" hoặc "P.CNTT" hoặc "BO HT", TT KTKV1 -> "Đối tác" hoặc "Kỹ thuật tổng trạm", TT VHKTTC -> "BO ATTT" hoặc "BO HT",...) sang 1 trong các phòng ban chuẩn thuộc danh mục phòng ban trên. Nếu không xác định được, để "PM Viettel".
   - "requiresApproval": true nếu là các đầu việc liên quan đến "nghiệm thu", "phê duyệt", "ký bàn giao", "ATP", "báo cáo BTGĐ", ngược lại để false.
3. Sinh tên Template ("name") và Mô tả ("description") tổng quát phản ánh đúng nội dung tài liệu.

NỘI DUNG VĂN BẢN CẦN PHÂN TÍCH:
---
${rawText}
---

HÃY TRẢ VỀ DUY NHẤT MỘT ĐỐI TƯỢNG JSON (không kèm markdown code fences hoặc giải thích) với cấu trúc:
{
  "name": "Tên mẫu quy trình gợi ý",
  "description": "Mô tả ngắn gọn phạm vi áp dụng của mẫu quy trình",
  "phases": [
    {
      "name": "Giai đoạn 1: [Tên]",
      "description": "Mô tả mục tiêu giai đoạn",
      "tasks": [
        {
          "title": "Tên đầu việc",
          "description": "Chi tiết công việc và đơn vị phối hợp",
          "defaultDepartment": "P.CNTT",
          "requiresApproval": false
        }
      ]
    }
  ]
}`;

  try {
    const ai = new GoogleGenAI({ apiKey: geminiKey });
    const response = await ai.models.generateContent({
      model: "gemini-3.6-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
      },
    });

    const text = response.text;
    if (!text) {
      return { error: "AI không phản hồi nội dung." };
    }

    const cleaned = text
      .replace(/^```json\s*/i, "")
      .replace(/^```\s*/i, "")
      .replace(/```\s*$/i, "")
      .trim();

    const parsed: GeneratedProjectTemplate = JSON.parse(cleaned);

    if (!parsed.phases || !Array.isArray(parsed.phases) || parsed.phases.length === 0) {
      return { error: "Không thể trích xuất được danh sách giai đoạn từ tài liệu." };
    }

    // Sanitize and ensure fallback departments
    const sanitizedPhases: GeneratedPhaseItem[] = parsed.phases.map((ph, pIdx) => ({
      name: ph.name || `Giai đoạn ${pIdx + 1}`,
      description: ph.description || "",
      tasks: (ph.tasks || []).map((t) => ({
        title: t.title || "Đầu việc mới",
        description: t.description || "",
        defaultDepartment: DEPARTMENTS.includes(t.defaultDepartment as any)
          ? t.defaultDepartment
          : "PM Viettel",
        requiresApproval: Boolean(t.requiresApproval),
      })),
    }));

    return {
      name: parsed.name || "Mẫu quy trình dự án mới",
      description: parsed.description || "",
      phases: sanitizedPhases,
    };
  } catch (err: any) {
    console.error("AI template generation error:", err);
    return { error: `Lỗi khi AI phân tích file: ${err?.message || String(err)}` };
  }
}
