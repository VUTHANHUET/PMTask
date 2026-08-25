import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getDocumentTemplate } from "@/lib/data/document-templates";

/**
 * GET /api/templates/[templateId]/download
 * Xác thực user và tạo signed URL để tải template file an toàn.
 */
export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ templateId: string }> },
) {
  const { templateId } = await params;
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const template = await getDocumentTemplate(supabase, templateId);
  if (!template) {
    return NextResponse.json({ error: "Không tìm thấy mẫu biểu" }, { status: 404 });
  }

  const { data, error } = await supabase.storage
    .from("document_templates")
    .createSignedUrl(template.filePath, 120, {
      download: template.fileName,
    });

  if (error || !data?.signedUrl) {
    console.error("Lỗi tạo signedUrl cho template:", error?.message);
    return NextResponse.json({ error: "Không thể tạo liên kết tải file" }, { status: 500 });
  }

  return NextResponse.redirect(data.signedUrl);
}
