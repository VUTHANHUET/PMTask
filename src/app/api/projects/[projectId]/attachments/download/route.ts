import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

/**
 * GET /api/projects/[projectId]/attachments/download?path=xxx
 * Tạo signed URL và redirect để download file đính kèm.
 */
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ projectId: string }> },
) {
  const { projectId } = await params;
  const storagePath = req.nextUrl.searchParams.get("path");

  if (!storagePath) {
    return NextResponse.json({ error: "Missing path" }, { status: 400 });
  }

  // Kiểm tra path thuộc đúng project (bảo vệ IDOR)
  if (!storagePath.startsWith(`${projectId}/`)) {
    return NextResponse.json({ error: "Invalid path" }, { status: 403 });
  }

  const supabase = await createClient();

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { data, error } = await supabase.storage
    .from("attachments")
    .createSignedUrl(storagePath, 60); // 1 phút

  if (error || !data) {
    return NextResponse.json({ error: error?.message ?? "Not found" }, { status: 404 });
  }

  return NextResponse.redirect(data.signedUrl);
}
