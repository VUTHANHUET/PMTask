import type { SupabaseClient } from "@supabase/supabase-js";

export interface AttachmentRow {
  id: string;
  taskId: string | null;
  projectId: string;
  storagePath: string;
  fileName: string;
  fileSize: number | null;
  mimeType: string | null;
  uploadedBy: string | null;
  uploaderName: string | null;
  createdAt: string;
}

/** Lấy danh sách file đính kèm của 1 task. */
export async function listAttachments(
  supabase: SupabaseClient,
  taskId: string,
): Promise<AttachmentRow[]> {
  const { data, error } = await supabase
    .from("attachments")
    .select("id, task_id, project_id, storage_path, file_name, file_size, mime_type, uploaded_by, created_at")
    .eq("task_id", taskId)
    .order("created_at", { ascending: false });

  if (error || !data) return [];

  // Lấy tên người upload
  const uploaderIds = [...new Set(data.map((a) => a.uploaded_by).filter(Boolean))];
  const nameMap = new Map<string, string>();
  if (uploaderIds.length > 0) {
    const { data: profiles } = await supabase
      .from("profiles")
      .select("id, full_name")
      .in("id", uploaderIds);
    for (const p of profiles ?? []) {
      nameMap.set(p.id, p.full_name ?? "");
    }
  }

  return data.map((a) => ({
    id: a.id,
    taskId: a.task_id,
    projectId: a.project_id,
    storagePath: a.storage_path,
    fileName: a.file_name,
    fileSize: a.file_size,
    mimeType: a.mime_type,
    uploadedBy: a.uploaded_by,
    uploaderName: a.uploaded_by ? (nameMap.get(a.uploaded_by) ?? null) : null,
    createdAt: a.created_at,
  }));
}

/** Tạo bản ghi attachment sau khi upload file lên Storage. */
export async function createAttachment(
  supabase: SupabaseClient,
  input: {
    taskId: string;
    projectId: string;
    storagePath: string;
    fileName: string;
    fileSize: number;
    mimeType: string;
  },
): Promise<{ error: string | null }> {
  const { data: { user } } = await supabase.auth.getUser();
  const { error } = await supabase.from("attachments").insert({
    task_id: input.taskId,
    project_id: input.projectId,
    storage_path: input.storagePath,
    file_name: input.fileName,
    file_size: input.fileSize,
    mime_type: input.mimeType,
    uploaded_by: user?.id ?? null,
  });
  return { error: error?.message ?? null };
}

/** Xoá attachment (xoá cả record DB + file trên Storage). */
export async function deleteAttachment(
  supabase: SupabaseClient,
  attachmentId: string,
): Promise<{ error: string | null }> {
  // Lấy storage_path trước khi xoá record
  const { data } = await supabase
    .from("attachments")
    .select("storage_path")
    .eq("id", attachmentId)
    .single();

  if (!data) return { error: "Không tìm thấy file." };

  // Xoá file trên Storage
  const { error: storageError } = await supabase.storage
    .from("attachments")
    .remove([data.storage_path]);
  if (storageError) return { error: storageError.message };

  // Xoá record DB
  const { error } = await supabase.from("attachments").delete().eq("id", attachmentId);
  return { error: error?.message ?? null };
}

/** Tạo signed URL để download file (có hiệu lực 1 giờ). */
export async function getAttachmentUrl(
  supabase: SupabaseClient,
  storagePath: string,
): Promise<{ url: string | null; error: string | null }> {
  const { data, error } = await supabase.storage
    .from("attachments")
    .createSignedUrl(storagePath, 3600); // 1 giờ

  if (error) return { url: null, error: error.message };
  return { url: data.signedUrl, error: null };
}
