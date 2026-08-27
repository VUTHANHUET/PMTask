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
 * Trích xuất bảng dữ liệu cấu trúc chuẩn Viettel (như file Phụ lục II) từ HTML
 */
function extractFromViettelTableHtml(html: string): GeneratedProjectTemplate | null {
  const rowMatches = html.match(/<tr[\s\S]*?<\/tr>/gi) || [];
  if (rowMatches.length < 3) return null;

  const phases: GeneratedPhaseItem[] = [];
  let currentPhase: GeneratedPhaseItem | null = null;
  let documentTitle = "Mẫu quy trình triển khai dự án (từ Phụ lục công việc)";

  // Lấy tiêu đề tài liệu nếu có
  const titleMatch = html.match(/<p><strong>([^<]+)<\/strong><\/p>/i);
  if (titleMatch?.[1]) {
    documentTitle = titleMatch[1].trim();
  }

  for (const row of rowMatches) {
    const cells = (row.match(/<td[\s\S]*?<\/td>/gi) || []).map((cell) =>
      cell
        .replace(/<[^>]+>/g, " ")
        .replace(/&amp;/g, "&")
        .replace(/\s+/g, " ")
        .trim(),
    );

    if (cells.length === 0) continue;
    const col0 = cells[0];
    const col1 = cells[1] || "";
    const col2 = cells[2] || "";
    const col3 = cells[3] || "";
    const col4 = cells[4] || "";
    const col5 = cells[5] || "";

    // Bỏ qua dòng tiêu đề bảng
    if (col0 === "TT" || col1.includes("Chi tiết công việc")) continue;

    // Nhận diện dòng Giai đoạn (Số La Mã I, II, III, IV, V, VI, VII, VIII, IX,...)
    const isRoman = /^[IVXLCDM]+$/i.test(col0);
    if (isRoman) {
      const cleanPhaseTitle = (col1 || "").replace(/^Giai đoạn\s*[0-9IVX]+[:\.]?\s*/i, "").trim();
      currentPhase = {
        name: `Giai đoạn ${col0}: ${cleanPhaseTitle}`,
        description: "",
        tasks: [],
      };
      phases.push(currentPhase);

      // Nếu dòng La Mã có kèm luôn thông tin ngày/đơn vị (vd: VIII, IX là các giai đoạn 1 đầu việc)
      if (col2 || col3 || col4) {
        currentPhase.tasks.push({
          title: cleanPhaseTitle,
          description:
            (col2 && col3 ? `Thời gian: ${col2} - ${col3}` : "") +
            (col5 ? ` | Đơn vị phối hợp: ${col5}` : ""),
          defaultDepartment: mapToStandardDepartment(col4),
          requiresApproval: /nghiệm thu|phê duyệt|ký|atp|bàn giao|báo cáo/i.test(cleanPhaseTitle),
        });
      }
      continue;
    }

    // Nhận diện dòng Đầu việc con (Tasks)
    if (currentPhase && col1) {
      const taskTitle = col1.trim();
      const taskDept = mapToStandardDepartment(col4);
      const isApproval = /nghiệm thu|phê duyệt|ký|atp|bàn giao|báo cáo/i.test(taskTitle);

      currentPhase.tasks.push({
        title: taskTitle,
        description:
          (col2 && col3 ? `Thời gian: ${col2} - ${col3}` : "") +
          (col5 ? ` | Đơn vị phối hợp: ${col5}` : ""),
        defaultDepartment: taskDept,
        requiresApproval: isApproval,
      });
    }
  }

  if (phases.length >= 2) {
    return {
      name: documentTitle,
      description: "Mẫu quy trình tự động bóc tách từ file kế hoạch chi tiết dự án.",
      phases,
    };
  }

  return null;
}

/**
 * Ánh xạ tên đơn vị trong tài liệu sang danh mục phòng ban chuẩn hệ thống
 */
function mapToStandardDepartment(rawDept?: string): string {
  if (!rawDept || !rawDept.trim()) return "PM Viettel";
  const dept = rawDept.trim();

  // Khớp chính xác
  if (DEPARTMENTS.includes(dept as any)) return dept;

  const upper = dept.toUpperCase();
  if (upper.includes("CNTT") || upper.includes("P.CNTT")) return "P.CNTT";
  if (upper.includes("ATTT") || upper.includes("AN TOÀN")) return "BO ATTT";
  if (upper.includes("VHKTTC") || upper.includes("VH&KT") || upper.includes("KTTC")) return "BO HT";
  if (upper.includes("KTKV") || upper.includes("TỔNG TRẠM") || upper.includes("TRẠM")) return "Kỹ thuật tổng trạm";
  if (upper.includes("VTS") || upper.includes("ĐỐI TÁC") || upper.includes("NHÀ THẦU")) return "Đối tác";
  if (upper.includes("IP") || upper.includes("P.IP")) return "P.IP và BO IP";
  if (upper.includes("ĐHML") || upper.includes("ĐIỀU HÀNH")) return "P.ĐHML";
  if (upper.includes("ỨNG DỤNG") || upper.includes("APP")) return "BO Ứng dụng";
  if (upper.includes("KHO") || upper.includes("VẬT TƯ")) return "Quản lý kho";

  return "PM Viettel";
}

/**
 * Trích xuất text và cấu trúc từ file Buffer
 */
export async function parseTemplateFile(
  buffer: Buffer,
  fileName: string,
): Promise<GeneratedProjectTemplate | { error: string }> {
  const isDocx =
    fileName.toLowerCase().endsWith(".docx") ||
    fileName.toLowerCase().endsWith(".doc");

  if (isDocx) {
    try {
      const htmlResult = await mammoth.convertToHtml({ buffer });
      const tableParsed = extractFromViettelTableHtml(htmlResult.value);
      if (tableParsed && tableParsed.phases.length > 0) {
        return tableParsed;
      }
    } catch (docxErr) {
      console.warn("Table extraction error, falling back to AI:", docxErr);
    }
  }

  // Fallback: Sử dụng Gemini AI phân tích nội dung text
  let rawText = "";
  if (isDocx) {
    const rawResult = await mammoth.extractRawText({ buffer });
    rawText = rawResult.value;
  } else {
    rawText = buffer.toString("utf-8");
  }

  return await generateProjectTemplateWithAi(rawText);
}

/**
 * Gọi AI để phân tích nội dung file nếu không phải dạng bảng chuẩn
 */
export async function generateProjectTemplateWithAi(
  rawText: string,
): Promise<GeneratedProjectTemplate | { error: string }> {
  if (!rawText || rawText.trim().length === 0) {
    return { error: "Không tìm thấy nội dung văn bản trong file tải lên." };
  }

  const supabase = createAdminClient();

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
   - "description": Mô tả chi tiết các bước, thời gian hoặc đơn vị phối hợp nếu có trong tài liệu.
   - "defaultDepartment": Tự động ánh xạ đơn vị chủ trì trong tài liệu sang 1 trong các phòng ban chuẩn thuộc danh mục phòng ban trên. Nếu không xác định được, để "PM Viettel".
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

    const sanitizedPhases: GeneratedPhaseItem[] = parsed.phases.map((ph, pIdx) => ({
      name: ph.name || `Giai đoạn ${pIdx + 1}`,
      description: ph.description || "",
      tasks: (ph.tasks || []).map((t) => ({
        title: t.title || "Đầu việc mới",
        description: t.description || "",
        defaultDepartment: mapToStandardDepartment(t.defaultDepartment),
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
