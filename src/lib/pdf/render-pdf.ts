import fs from "node:fs";
import path from "node:path";
import { PDFDocument, rgb } from "pdf-lib";
import fontkit from "@pdf-lib/fontkit";

export interface RenderPdfOptions {
  title: string;
  projectName: string;
  projectCode?: string | null;
  taskTitle: string;
  content: string;
}

/**
 * Chia đoạn văn bản thành các dòng vừa vặn với độ rộng maxWidth của trang.
 */
function wrapText(text: string, maxWidth: number, fontSize: number, font: any): string[] {
  let cleanText = text;

  // Bảo vệ: Nếu text là chuỗi JSON raw, trích xuất full_text
  if (cleanText.includes('"full_text"')) {
    try {
      const parsed = JSON.parse(cleanText.replace(/^```json\s*/i, "").replace(/```\s*$/i, "").trim());
      if (parsed.full_text) {
        cleanText = parsed.full_text;
      }
    } catch {
      const match = cleanText.match(/"full_text"\s*:\s*"([\s\S]*?)"(?=\s*\}|\s*,\s*"replacements")/);
      if (match?.[1]) {
        cleanText = match[1].replace(/\\n/g, "\n").replace(/\\t/g, "  ").replace(/\\"/g, '"');
      }
    }
  }

  // Chuyển ký tự tab thành khoảng trắng
  cleanText = cleanText.replace(/\t/g, "    ");

  const lines: string[] = [];
  const paragraphs = cleanText.split("\n");

  for (const para of paragraphs) {
    // Làm sạch markdown formatting thô
    const cleanedPara = para.replace(/\*\*(.*?)\*\*/g, "$1").replace(/^#+\s*/, "");

    if (!cleanedPara.trim()) {
      lines.push("");
      continue;
    }

    const words = cleanedPara.split(" ");
    let currentLine = "";

    for (const word of words) {
      const candidate = currentLine ? `${currentLine} ${word}` : word;
      const width = font.widthOfTextAtSize(candidate, fontSize);

      if (width <= maxWidth) {
        currentLine = candidate;
      } else {
        if (currentLine) {
          lines.push(currentLine);
        }
        currentLine = word;
      }
    }

    if (currentLine) {
      lines.push(currentLine);
    }
  }

  return lines;
}

export async function renderDocumentToPdf(options: RenderPdfOptions): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.create();
  pdfDoc.registerFontkit(fontkit);

  // Load TrueType fonts with full Unicode/Vietnamese support
  const fontPath = path.join(process.cwd(), "src/assets/fonts/Arial.ttf");
  const boldFontPath = path.join(process.cwd(), "src/assets/fonts/Arial-Bold.ttf");

  let font: any;
  let boldFont: any;

  if (fs.existsSync(fontPath)) {
    font = await pdfDoc.embedFont(fs.readFileSync(fontPath));
  } else if (fs.existsSync("/System/Library/Fonts/Supplemental/Arial.ttf")) {
    font = await pdfDoc.embedFont(fs.readFileSync("/System/Library/Fonts/Supplemental/Arial.ttf"));
  } else {
    throw new Error("Không tìm thấy font chữ hỗ trợ tiếng Việt trên hệ thống.");
  }

  if (fs.existsSync(boldFontPath)) {
    boldFont = await pdfDoc.embedFont(fs.readFileSync(boldFontPath));
  } else if (fs.existsSync("/System/Library/Fonts/Supplemental/Arial Bold.ttf")) {
    boldFont = await pdfDoc.embedFont(fs.readFileSync("/System/Library/Fonts/Supplemental/Arial Bold.ttf"));
  } else {
    boldFont = font;
  }

  const pageWidth = 595.28; // A4 width
  const pageHeight = 841.89; // A4 height
  const margin = 54; // ~1.9cm standard margin
  const contentWidth = pageWidth - margin * 2;

  const fontSize = 11;
  const lineHeight = 16.5;
  const headerHeight = 65;
  const footerHeight = 40;

  // Process text lines
  const lines = wrapText(options.content, contentWidth, fontSize, font);

  let currentPage = pdfDoc.addPage([pageWidth, pageHeight]);
  let yPosition = pageHeight - headerHeight;
  let pageNumber = 1;

  const drawHeader = (page: typeof currentPage) => {
    // Top company line
    page.drawText("TỔNG CÔNG TY MẠNG LƯỚI VIETTEL (VIETTEL NETWORKS)", {
      x: margin,
      y: pageHeight - 32,
      size: 8.5,
      font: boldFont,
      color: rgb(0.933, 0, 0.2), // Viettel Red #EE0033
    });

    page.drawText(`PMTask | Dự án: ${options.projectName}`, {
      x: margin,
      y: pageHeight - 44,
      size: 8,
      font,
      color: rgb(0.45, 0.45, 0.45),
    });

    // Separator line
    page.drawLine({
      start: { x: margin, y: pageHeight - 50 },
      end: { x: pageWidth - margin, y: pageHeight - 50 },
      thickness: 0.75,
      color: rgb(0.85, 0.85, 0.85),
    });
  };

  const drawFooter = (page: typeof currentPage, pageNum: number) => {
    page.drawLine({
      start: { x: margin, y: 35 },
      end: { x: pageWidth - margin, y: 35 },
      thickness: 0.5,
      color: rgb(0.85, 0.85, 0.85),
    });

    const pageText = `Trang ${pageNum}`;
    const pageTextWidth = font.widthOfTextAtSize(pageText, 8);
    page.drawText(pageText, {
      x: pageWidth - margin - pageTextWidth,
      y: 22,
      size: 8,
      font,
      color: rgb(0.5, 0.5, 0.5),
    });

    const dateText = `Tạo ngày: ${new Date().toLocaleDateString("vi-VN")}`;
    page.drawText(dateText, {
      x: margin,
      y: 22,
      size: 8,
      font,
      color: rgb(0.5, 0.5, 0.5),
    });
  };

  drawHeader(currentPage);

  for (let i = 0; i < lines.length; i++) {
    const rawLine = lines[i];

    // Check if new page is needed
    if (yPosition < footerHeight + 15) {
      drawFooter(currentPage, pageNumber);
      currentPage = pdfDoc.addPage([pageWidth, pageHeight]);
      pageNumber++;
      drawHeader(currentPage);
      yPosition = pageHeight - headerHeight;
    }

    if (rawLine === "") {
      yPosition -= lineHeight * 0.5;
      continue;
    }

    // Line classifiers
    const isMotto1 = /CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM/i.test(rawLine);
    const isMotto2 = /Độc lập\s*-\s*Tự do\s*-\s*Hạnh phúc/i.test(rawLine);
    const isMainTitle =
      !isMotto1 &&
      (i < 8 && rawLine.toUpperCase() === rawLine && rawLine.length > 5 && rawLine.length < 60);
    const isSectionHeader = /^[0-9IVX]+[\.\)]|\bTIÊU ĐỀ\b|\bCĂN CỨ\b|\bKÍNH GỬI\b|\bNỘI DUNG\b|\bKẾT LUẬN\b/i.test(rawLine);
    const isSignatureTitle = /^(Người làm đơn|Người trình|Thủ trưởng đơn vị|ĐẠI DIỆN BÊN|GIÁM ĐỐC|TRƯỞNG PHÒNG)/i.test(rawLine);

    if (isMotto1 || isMotto2) {
      const mottoSize = 10.5;
      const targetFont = isMotto1 ? boldFont : font;
      const width = targetFont.widthOfTextAtSize(rawLine, mottoSize);
      const x = (pageWidth - width) / 2;
      currentPage.drawText(rawLine, {
        x,
        y: yPosition,
        size: mottoSize,
        font: targetFont,
        color: rgb(0.1, 0.1, 0.1),
      });
      yPosition -= lineHeight * 1.1;
    } else if (isMainTitle) {
      yPosition -= 4;
      const titleSize = 13.5;
      const width = boldFont.widthOfTextAtSize(rawLine, titleSize);
      const x = Math.max(margin, (pageWidth - width) / 2);
      currentPage.drawText(rawLine, {
        x,
        y: yPosition,
        size: titleSize,
        font: boldFont,
        color: rgb(0.1, 0.1, 0.1),
      });
      yPosition -= lineHeight * 1.4;
    } else if (isSectionHeader || isSignatureTitle) {
      yPosition -= 2;
      currentPage.drawText(rawLine, {
        x: margin,
        y: yPosition,
        size: fontSize,
        font: boldFont,
        color: rgb(0.15, 0.15, 0.15),
      });
      yPosition -= lineHeight * 1.1;
    } else {
      currentPage.drawText(rawLine, {
        x: margin,
        y: yPosition,
        size: fontSize,
        font,
        color: rgb(0.2, 0.2, 0.2),
      });
      yPosition -= lineHeight;
    }
  }

  drawFooter(currentPage, pageNumber);

  return await pdfDoc.save();
}
