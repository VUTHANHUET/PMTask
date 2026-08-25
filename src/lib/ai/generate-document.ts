import { GoogleGenAI } from "@google/genai";
import { createAdminClient } from "@/lib/supabase/admin";
import { buildPrompt, type DocumentContext, type DocumentTemplate } from "./templates";

export interface GenerateDocumentResult {
  content: string;
  replacements?: Record<string, string>;
}

/**
 * Gọi AI để sinh nội dung văn bản dựa trên template và context.
 * Nếu có rawTemplateText từ file .docx tải lên, AI sẽ bám sát 100% cấu trúc gốc
 * và trả về bảng thay thế dữ liệu (replacements) để điền vào file Word gốc.
 */
export async function generateDocument(
  template: DocumentTemplate,
  context: DocumentContext,
  rawTemplateText?: string | null,
): Promise<GenerateDocumentResult | { error: string }> {
  const supabase = createAdminClient();

  // Đọc API key (dùng service role)
  const { data: geminiRow } = await supabase
    .from("app_settings")
    .select("value")
    .eq("key", "gemini_api_key")
    .single();

  const geminiKey = geminiRow?.value;

  if (!geminiKey) {
    return { error: "Chưa cấu hình API key AI. Vào Cài đặt → Tích hợp AI để thêm key." };
  }

  let prompt = "";

  if (rawTemplateText && rawTemplateText.trim().length > 0) {
    prompt = `Bạn là chuyên gia soạn thảo văn bản hành chính & kỹ thuật tại Viettel Networks.
Nhiệm vụ của bạn là ĐIỀN DỮ LIỆU THỰC TẾ CỦA DỰ ÁN VÀO FILE BIỂU MẪU CỦA ĐƠN VỊ.

QUY TẮC BẮT BUỘC:
1. Giữ nguyên 100% cấu trúc, tiêu đề, các mục, câu chữ cố định, quốc hiệu, tiêu ngữ của mẫu gốc.
2. Xác định tất cả các vị trí cần điền (dấu chấm ".....", thẻ "[...]", "{...}", hoặc các dòng thông tin còn trống).
3. Sử dụng thông tin dự án bên dưới để điền chính xác, chuyên nghiệp, đúng nghiệp vụ viễn thông/dự án.

THÔNG TIN DỰ ÁN CẦN ĐIỀN:
- Tên dự án: ${context.projectName}
- Mã dự án: ${context.projectCode ?? "N/A"}
- Đối tác: ${context.partnerName ?? "N/A"}
- Giai đoạn: ${context.phaseName}
- Đầu việc: ${context.taskTitle}
- Phòng ban: ${context.department ?? "N/A"}
- Người phụ trách: ${context.assigneeName ?? "N/A"}
- Ngày bắt đầu: ${context.plannedStart ?? "N/A"}
- Hạn hoàn thành: ${context.deadline ?? "N/A"}
- Đầu mối phối hợp: ${context.contacts.length > 0 ? context.contacts.map(c => `${c.name} (${c.organization}) - ${c.info}`).join("; ") : "N/A"}
- Ngày lập: ${context.currentDate}

NỘI DUNG MẪU BIỂU GỐC CỦA ĐƠN VỊ:
---
${rawTemplateText}
---

HÃY TRẢ VỀ DUY NHẤT MỘT ĐỐI TƯỢNG JSON với cấu trúc (không kèm giải thích bên ngoài):
{
  "replacements": {
    "đoạn_dấu_chấm_hoặc_thẻ_cần_thay_thế_1": "giá_trị_điền_1",
    "đoạn_dấu_chấm_hoặc_thẻ_cần_thay_thế_2": "giá_trị_điền_2"
  },
  "full_text": "Toàn bộ nội dung văn bản sau khi đã được điền hoàn chỉnh theo đúng 100% cấu trúc mẫu biểu gốc"
}`;
  } else {
    prompt = buildPrompt(template, context);
  }

  try {
    const ai = new GoogleGenAI({ apiKey: geminiKey });
    const candidateModels = ["gemini-3.6-flash", "gemini-2.5-flash-lite", "gemini-2.5-flash"];

    let lastError: Error | null = null;
    for (const model of candidateModels) {
      try {
        const response = await ai.models.generateContent({
          model,
          contents: prompt,
        });

        const text = response.text;
        if (text) {
          if (rawTemplateText) {
            // Parse JSON response
            try {
              const cleaned = text.replace(/```json\s*/gi, "").replace(/```\s*$/gi, "").trim();
              const parsed = JSON.parse(cleaned);
              return {
                content: parsed.full_text || text,
                replacements: parsed.replacements || {},
              };
            } catch {
              return { content: text };
            }
          }
          return { content: text };
        }
      } catch (err) {
        lastError = err instanceof Error ? err : new Error(String(err));
      }
    }

    throw lastError || new Error("AI không trả về nội dung.");
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    console.error("AI generate error:", message);
    return { error: `Lỗi khi gọi AI: ${message}` };
  }
}
