"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { canManageTemplates } from "@/lib/auth/permissions";
import {
  createDocumentTemplate,
  deleteDocumentTemplate,
} from "@/lib/data/document-templates";
import {
  TEMPLATE_CATEGORIES,
  type TemplateCategory,
} from "@/lib/constants/template-categories";
import type { Role } from "@/lib/constants/roles";

export interface TemplateActionState {
  error: string | null;
  success?: boolean;
}

const MAX_TEMPLATE_SIZE = 25 * 1024 * 1024; // 25MB cho mẫu biểu

export async function uploadTemplateAction(
  _prevState: TemplateActionState,
  formData: FormData,
): Promise<TemplateActionState> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Phiên đăng nhập đã hết hạn, vui lòng tải lại trang." };

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  const role = (profile?.role ?? "member") as Role;
  if (!canManageTemplates(role)) {
    return { error: "Chỉ Quản trị viên hoặc PM mới có quyền upload mẫu biểu." };
  }

  const name = (formData.get("name") as string)?.trim();
  const category = (formData.get("category") as string)?.trim() as TemplateCategory;
  const description = (formData.get("description") as string)?.trim() || null;
  const file = formData.get("file") as File | null;

  if (!name || name.length < 2) {
    return { error: "Vui lòng nhập tên mẫu biểu hợp lệ." };
  }

  if (!TEMPLATE_CATEGORIES.includes(category)) {
    return { error: "Vui lòng chọn danh mục mẫu biểu hợp lệ." };
  }

  if (!file || file.size === 0) {
    return { error: "Vui lòng chọn file mẫu biểu tải lên." };
  }

  if (file.size > MAX_TEMPLATE_SIZE) {
    return { error: "Dung lượng file tối đa 25MB." };
  }

  // Upload lên Storage: path = {category}/{uuid}-{filename}
  const uuid = crypto.randomUUID();
  const safeName = file.name.replace(/[^a-zA-Z0-9À-ỹ.\s-]/g, "").trim() || "template";
  const storagePath = `${category}/${uuid}-${safeName}`;

  const arrayBuffer = await file.arrayBuffer();
  const { error: uploadError } = await supabase.storage
    .from("document_templates")
    .upload(storagePath, arrayBuffer, {
      contentType: file.type || "application/octet-stream",
      upsert: false,
    });

  if (uploadError) {
    return { error: `Lỗi tải file lên hệ thống: ${uploadError.message}` };
  }

  // Lưu record vào DB
  const result = await createDocumentTemplate(supabase, {
    name,
    category,
    description,
    filePath: storagePath,
    fileName: file.name,
    fileSize: file.size,
    fileType: file.type || "application/octet-stream",
    uploadedBy: user.id,
  });

  if ("error" in result) {
    return { error: result.error };
  }

  revalidatePath("/templates");
  return { error: null, success: true };
}

export async function deleteTemplateAction(
  templateId: string,
): Promise<{ error: string | null }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Phiên đăng nhập đã hết hạn." };

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  const role = (profile?.role ?? "member") as Role;
  if (!canManageTemplates(role)) {
    return { error: "Không có quyền xoá mẫu biểu." };
  }

  const result = await deleteDocumentTemplate(supabase, templateId);
  revalidatePath("/templates");
  return result;
}
