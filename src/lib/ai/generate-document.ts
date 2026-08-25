import { GoogleGenAI } from "@google/genai";
import { createAdminClient } from "@/lib/supabase/admin";
import { buildPrompt, type DocumentContext, type DocumentTemplate } from "./templates";

export interface GenerateDocumentResult {
  content: string;
  replacements?: Record<string, string>;
}

/**
 * Trích xuất an toàn full_text và replacements từ phản hồi AI kể cả khi JSON bị lỗi định dạng ký tự thoát.
 */
function parseAiResponse(rawText: string): { fullText: string; replacements: Record<string, string> } {
  const cleaned = rawText
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/```\s*$/i, "")
    .trim();

  // 1. Thử JSON.parse chuẩn
  try {
    const parsed = JSON.parse(cleaned);
    if (parsed.full_text) {
      return {
        fullText: String(parsed.full_text).trim(),
        replacements: parsed.replacements || {},
      };
    }
  } catch {
    // Tiếp tục fallback bên dưới
  }

  // 2. Fallback regex trích xuất "full_text"
  const fullTextMatch = cleaned.match(/"full_text"\s*:\s*"([\s\S]*?)"(?=\s*\}|\s*,\s*"replacements")/);
  let extractedFullText = "";
  if (fullTextMatch?.[1]) {
    extractedFullText = fullTextMatch[1]
      .replace(/\\n/g, "\n")
      .replace(/\\t/g, "\t")
      .replace(/\\"/g, '"');
  }

  // 3. Fallback regex trích xuất "replacements"
  const replacements: Record<string, string> = {};
  const replacementsMatch = cleaned.match(/"replacements"\s*:\s*\{([\s\S]*?)\}/);
  if (replacementsMatch?.[1]) {
    const kvPairs = replacementsMatch[1].matchAll(/"([^"]+)"\s*:\s*"([^"]+)"/g);
    for (const m of kvPairs) {
      if (m[1] && m[2]) {
        replacements[m[1]] = m[2];
      }
    }
  }

  if (extractedFullText) {
    return { fullText: extractedFullText, replacements };
  }

  // 4. Nếu không thể trích xuất JSON, làm sạch các trường JSON khỏi văn bản thô
  const sanitizedText = cleaned
    .replace(/\{\s*"replacements"[\s\S]*?"full_text"\s*:\s*"/i, "")
    .replace(/"\s*\}\s*$/i, "")
    .replace(/\\n/g, "\n")
    .replace(/\\t/g, "\t")
    .replace(/\\"/g, '"')
    .trim();

  return { fullText: sanitizedText || cleaned, replacements };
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
  const isCustomDocx = Boolean(rawTemplateText && rawTemplateText.trim().length > 0);

  if (isCustomDocx) {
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

HÃY TRẢ VỀ DUY NHẤT MỘT ĐỐI TƯỢNG JSON với cấu trúc (không kèm markdown code fence hoặc giải thích bên ngoài):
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
    const candidateModels = ["gemini-3.6-flash"];

    let lastError: Error | null = null;
    for (const model of candidateModels) {
      try {
        const response = await ai.models.generateContent({
          model,
          contents: prompt,
          config: isCustomDocx
            ? {
                responseMimeType: "application/json",
              }
            : undefined,
        });

        const text = response.text;
        if (text) {
          if (isCustomDocx) {
            const { fullText, replacements } = parseAiResponse(text);
            return {
              content: fullText,
              replacements,
            };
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
