import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getTaskDetail } from "@/lib/data/tasks";
import { getDocumentTemplate } from "@/lib/data/document-templates";
import { generateDocument } from "@/lib/ai/generate-document";
import { renderDocumentToPdf } from "@/lib/pdf/render-pdf";
import { extractTextFromDocx, fillDocxTemplate } from "@/lib/docx/fill-docx-template";
import {
  type DocumentTemplate,
  TEMPLATE_LABELS,
} from "@/lib/ai/templates";

const VALID_TEMPLATES: DocumentTemplate[] = [
  "bien-ban-nghiem-thu",
  "to-trinh-phe-duyet",
  "bien-ban-ban-giao",
  "bao-cao-tien-do",
  "change-request",
];

export async function GET(
  req: Request,
  {
    params,
  }: {
    params: Promise<{ projectId: string; taskId: string }>;
  },
) {
  const { projectId, taskId } = await params;
  const url = new URL(req.url);
  const template = url.searchParams.get("template") as DocumentTemplate | null;
  const uploadedTemplateId = url.searchParams.get("uploadedTemplateId");
  const format = url.searchParams.get("format") || "docx"; // 'docx' | 'pdf'

  if (!template || !VALID_TEMPLATES.includes(template)) {
    return NextResponse.json(
      { error: "Template không hợp lệ. Các loại hỗ trợ: " + VALID_TEMPLATES.join(", ") },
      { status: 400 },
    );
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Get task detail
  const task = await getTaskDetail(supabase, taskId);
  if (!task || task.projectId !== projectId) {
    return NextResponse.json({ error: "Không tìm thấy task" }, { status: 404 });
  }

  // Lấy thông tin & nội dung file mẫu biểu tuỳ chỉnh (nếu người dùng chọn từ thư viện)
  let customTemplate = null;
  let rawTemplateText: string | null = null;
  let templateBuffer: Buffer | null = null;

  if (uploadedTemplateId) {
    customTemplate = await getDocumentTemplate(supabase, uploadedTemplateId);

    if (customTemplate) {
      // Tải file từ storage bằng admin client
      const adminSupabase = createAdminClient();
      const { data: fileData, error: downloadError } = await adminSupabase.storage
        .from("document_templates")
        .download(customTemplate.filePath);

      if (!downloadError && fileData) {
        templateBuffer = Buffer.from(await fileData.arrayBuffer());
        const isDocx =
          customTemplate.fileName.endsWith(".docx") ||
          customTemplate.fileType.includes("wordprocessingml");

        if (isDocx && templateBuffer) {
          rawTemplateText = await extractTextFromDocx(templateBuffer);
        }
      }
    }
  }

  // Prepare context
  const context = {
    projectName: task.projectName,
    projectCode: task.projectCode,
    partnerName: task.partnerName,
    taskTitle: task.title,
    phaseName: task.phaseName,
    department: task.department,
    assigneeName: task.assigneeName,
    deadline: task.deadline,
    plannedStart: task.plannedStart,
    contacts: task.contacts.map((c) => ({
      name: c.contactName,
      organization: c.organization,
      info: c.contactInfo,
    })),
    currentDate: new Date().toLocaleDateString("vi-VN"),
    customTemplateName: customTemplate?.name ?? null,
    customTemplateDescription: customTemplate?.description ?? null,
    customTemplateFileName: customTemplate?.fileName ?? null,
  };

  // 1. Generate text & placeholder replacements via AI
  const aiResult = await generateDocument(template, context, rawTemplateText);
  if ("error" in aiResult) {
    return NextResponse.json({ error: aiResult.error }, { status: 400 });
  }

  const safeTitle = (customTemplate?.name || task.title)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "_");

  // 2. Xuất theo định dạng yêu cầu (.docx hoặc .pdf)
  if (format === "docx" && templateBuffer && customTemplate?.fileName.endsWith(".docx")) {
    try {
      // Điền trực tiếp vào file .docx gốc (giữ nguyên 100% font, size, tables, format)
      const filledDocxBuffer = await fillDocxTemplate(
        templateBuffer,
        aiResult.replacements || {},
      );

      const fileName = `${safeTitle || "Van_ban"}.docx`;

      return new NextResponse(new Uint8Array(filledDocxBuffer), {
        status: 200,
        headers: {
          "Content-Type":
            "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
          "Content-Disposition": `attachment; filename*=UTF-8''${encodeURIComponent(fileName)}`,
        },
      });
    } catch (docxErr: any) {
      console.error("Docx filling error:", docxErr);
      return NextResponse.json(
        { error: "Lỗi điền dữ liệu vào file Word: " + docxErr.message },
        { status: 500 },
      );
    }
  }

  // Xuất file PDF (cho cả template gốc hoặc chuẩn hệ thống)
  try {
    const pdfBytes = await renderDocumentToPdf({
      title: customTemplate?.name || TEMPLATE_LABELS[template],
      projectName: task.projectName,
      projectCode: task.projectCode,
      taskTitle: task.title,
      content: aiResult.content,
    });

    const fileName = `${safeTitle || "Van_ban"}.pdf`;

    return new NextResponse(Buffer.from(pdfBytes), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename*=UTF-8''${encodeURIComponent(fileName)}`,
      },
    });
  } catch (pdfErr: any) {
    console.error("PDF render error:", pdfErr);
    return NextResponse.json(
      { error: "Lỗi render PDF: " + (pdfErr?.message ?? String(pdfErr)) },
      { status: 500 },
    );
  }
}
