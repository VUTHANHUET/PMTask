import PizZip from "pizzip";
import Docxtemplater from "docxtemplater";
import mammoth from "mammoth";

export interface DocxPlaceholderMapping {
  [key: string]: string;
}

/**
 * Trích xuất text thô từ file .docx để AI phân tích cấu trúc
 */
export async function extractTextFromDocx(buffer: Buffer): Promise<string> {
  try {
    const result = await mammoth.extractRawText({ buffer });
    return result.value || "";
  } catch (err) {
    console.error("Lỗi extractTextFromDocx:", err);
    return "";
  }
}

/**
 * Điền dữ liệu vào file template .docx trong khi giữ nguyên 100% định dạng,
 * font chữ, cỡ chữ, bảng biểu, căn lề và bố cục trang.
 */
export async function fillDocxTemplate(
  templateBuffer: Buffer,
  replacements: DocxPlaceholderMapping,
): Promise<Buffer> {
  const zip = new PizZip(templateBuffer);

  // 1. Thử dùng Docxtemplater cho các file có cú pháp {placeholder}
  try {
    const doc = new Docxtemplater(zip, {
      paragraphLoop: true,
      linebreaks: true,
      delimiters: { start: "{", end: "}" },
      nullGetter: () => "",
    });

    doc.render(replacements);
    const buf = doc.getZip().generate({
      type: "nodebuffer",
      compression: "DEFLATE",
    });
    return buf as Buffer;
  } catch (docxtemplaterError) {
    // Nếu file không dùng thẻ {tag} chuẩn mà dùng dấu chấm ... hoặc text tự do,
    // ta tiếp tục với phương thức thay thế an toàn trên XML document
  }

  // 2. Thay thế trực tiếp trên các file XML chính trong zip (document.xml, header*.xml, footer*.xml)
  try {
    const xmlFiles = Object.keys(zip.files).filter(
      (path) =>
        path === "word/document.xml" ||
        path.startsWith("word/header") ||
        path.startsWith("word/footer"),
    );

    for (const xmlPath of xmlFiles) {
      let content = zip.files[xmlPath].asText();

      // Thay thế từng cặp key -> value
      for (const [pattern, value] of Object.entries(replacements)) {
        if (!pattern || pattern.trim() === "") continue;

        // Escape regex special chars
        const escaped = pattern.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        const regex = new RegExp(escaped, "g");

        // Escape XML entities cho value
        const xmlSafeValue = String(value)
          .replace(/&/g, "&amp;")
          .replace(/</g, "&lt;")
          .replace(/>/g, "&gt;");

        content = content.replace(regex, xmlSafeValue);
      }

      zip.file(xmlPath, content);
    }

    const outputBuffer = zip.generate({
      type: "nodebuffer",
      compression: "DEFLATE",
    });

    return outputBuffer as Buffer;
  } catch (xmlError) {
    console.error("Lỗi thay thế XML trong docx:", xmlError);
    return templateBuffer; // Fallback trả về file gốc nếu có lỗi
  }
}
