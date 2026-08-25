import type { SupabaseClient } from "@supabase/supabase-js";
import type { TemplateCategory } from "@/lib/constants/template-categories";

export interface DocumentTemplateItem {
  id: string;
  name: string;
  category: TemplateCategory;
  description: string | null;
  filePath: string;
  fileName: string;
  fileSize: number;
  fileType: string;
  uploadedBy: string | null;
  uploaderName?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateDocumentTemplateInput {
  name: string;
  category: TemplateCategory;
  description?: string | null;
  filePath: string;
  fileName: string;
  fileSize: number;
  fileType: string;
  uploadedBy: string;
}

/**
 * Lấy danh sách mẫu biểu (có thể lọc theo category).
 */
export async function listDocumentTemplates(
  supabase: SupabaseClient,
  category?: TemplateCategory,
): Promise<DocumentTemplateItem[]> {
  let query = supabase
    .from("document_templates")
    .select(`
      id,
      name,
      category,
      description,
      file_path,
      file_name,
      file_size,
      file_type,
      uploaded_by,
      created_at,
      updated_at,
      profiles:uploaded_by (full_name)
    `)
    .order("created_at", { ascending: false });

  if (category) {
    query = query.eq("category", category);
  }

  const { data, error } = await query;
  if (error || !data) {
    console.error("Lỗi listDocumentTemplates:", error?.message);
    return [];
  }

  return data.map((d: any) => {
    const profile = Array.isArray(d.profiles) ? d.profiles[0] : d.profiles;
    return {
      id: d.id,
      name: d.name,
      category: d.category as TemplateCategory,
      description: d.description,
      filePath: d.file_path,
      fileName: d.file_name,
      fileSize: d.file_size,
      fileType: d.file_type,
      uploadedBy: d.uploaded_by,
      uploaderName: profile?.full_name ?? null,
      createdAt: d.created_at,
      updatedAt: d.updated_at,
    };
  });
}

/**
 * Lấy chi tiết 1 mẫu biểu theo ID.
 */
export async function getDocumentTemplate(
  supabase: SupabaseClient,
  id: string,
): Promise<DocumentTemplateItem | null> {
  const { data, error } = await supabase
    .from("document_templates")
    .select(`
      id,
      name,
      category,
      description,
      file_path,
      file_name,
      file_size,
      file_type,
      uploaded_by,
      created_at,
      updated_at,
      profiles:uploaded_by (full_name)
    `)
    .eq("id", id)
    .single();

  if (error || !data) return null;

  const profile = Array.isArray(data.profiles) ? data.profiles[0] : data.profiles;
  return {
    id: data.id,
    name: data.name,
    category: data.category as TemplateCategory,
    description: data.description,
    filePath: data.file_path,
    fileName: data.file_name,
    fileSize: data.file_size,
    fileType: data.file_type,
    uploadedBy: data.uploaded_by,
    uploaderName: profile?.full_name ?? null,
    createdAt: data.created_at,
    updatedAt: data.updated_at,
  };
}

/**
 * Tạo bản ghi mẫu biểu mới.
 */
export async function createDocumentTemplate(
  supabase: SupabaseClient,
  input: CreateDocumentTemplateInput,
): Promise<{ id: string } | { error: string }> {
  const templateId = crypto.randomUUID();

  const { error } = await supabase.from("document_templates").insert({
    id: templateId,
    name: input.name,
    category: input.category,
    description: input.description || null,
    file_path: input.filePath,
    file_name: input.fileName,
    file_size: input.fileSize,
    file_type: input.fileType,
    uploaded_by: input.uploadedBy,
  });

  if (error) return { error: error.message };
  return { id: templateId };
}

/**
 * Xoá mẫu biểu (cả trong DB và trong Storage).
 */
export async function deleteDocumentTemplate(
  supabase: SupabaseClient,
  id: string,
): Promise<{ error: string | null }> {
  const template = await getDocumentTemplate(supabase, id);
  if (!template) return { error: "Không tìm thấy mẫu biểu" };

  // 1. Xoá file trong storage
  const { error: storageError } = await supabase.storage
    .from("document_templates")
    .remove([template.filePath]);

  if (storageError) {
    console.warn("Lỗi xoá file template trong storage:", storageError.message);
  }

  // 2. Xoá bản ghi trong DB
  const { error: dbError } = await supabase
    .from("document_templates")
    .delete()
    .eq("id", id);

  return { error: dbError?.message ?? null };
}
