"use server";

import fs from "node:fs";
import path from "node:path";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import {
  createProjectTemplate,
  updateProjectTemplate,
  deleteProjectTemplate,
  type CreateProjectTemplateInput,
} from "@/lib/data/project-templates";
import {
  extractTextFromFileBuffer,
  generateProjectTemplateWithAi,
  type GeneratedProjectTemplate,
} from "@/lib/ai/generate-project-template";

export interface TemplateActionState {
  error: string | null;
  success?: boolean;
}

export async function createProjectTemplateAction(
  _prevState: TemplateActionState,
  formData: FormData,
): Promise<TemplateActionState> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const name = formData.get("name") as string;
  const description = formData.get("description") as string;
  const isDefault = formData.get("isDefault") === "true" || formData.get("isDefault") === "on";
  const rawStructure = formData.get("structure") as string;

  if (!name || name.trim().length < 3) {
    return { error: "Tên mẫu quy trình cần ít nhất 3 ký tự." };
  }

  let phases: CreateProjectTemplateInput["phases"] = [];
  try {
    phases = JSON.parse(rawStructure || "[]");
  } catch {
    return { error: "Cấu trúc giai đoạn không hợp lệ." };
  }

  if (!phases || phases.length === 0) {
    return { error: "Mẫu quy trình cần ít nhất 1 giai đoạn." };
  }

  const result = await createProjectTemplate(
    supabase,
    {
      name: name.trim(),
      description: description?.trim() || null,
      isDefault,
      phases,
    },
    user.id,
  );

  if ("error" in result) {
    return { error: result.error };
  }

  revalidatePath("/project-templates");
  revalidatePath("/projects/new");
  redirect("/project-templates");
}

export async function updateProjectTemplateAction(
  templateId: string,
  _prevState: TemplateActionState,
  formData: FormData,
): Promise<TemplateActionState> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const name = formData.get("name") as string;
  const description = formData.get("description") as string;
  const isDefault = formData.get("isDefault") === "true" || formData.get("isDefault") === "on";
  const rawStructure = formData.get("structure") as string;

  if (!name || name.trim().length < 3) {
    return { error: "Tên mẫu quy trình cần ít nhất 3 ký tự." };
  }

  let phases: CreateProjectTemplateInput["phases"] = [];
  try {
    phases = JSON.parse(rawStructure || "[]");
  } catch {
    return { error: "Cấu trúc giai đoạn không hợp lệ." };
  }

  if (!phases || phases.length === 0) {
    return { error: "Mẫu quy trình cần ít nhất 1 giai đoạn." };
  }

  const result = await updateProjectTemplate(supabase, templateId, {
    name: name.trim(),
    description: description?.trim() || null,
    isDefault,
    phases,
  });

  if ("error" in result) {
    return { error: result.error };
  }

  revalidatePath("/project-templates");
  revalidatePath(`/project-templates/${templateId}`);
  revalidatePath("/projects/new");
  redirect("/project-templates");
}

export async function deleteProjectTemplateAction(templateId: string) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const result = await deleteProjectTemplate(supabase, templateId);
  if ("error" in result) {
    throw new Error(result.error);
  }

  revalidatePath("/project-templates");
  revalidatePath("/projects/new");
  return { success: true };
}

/**
 * Server action upload file văn bản kế hoạch (Word/Text) và dùng AI trích xuất cấu trúc Template
 */
export async function parseProjectTemplateFromFileAction(
  formData: FormData,
): Promise<{ data?: GeneratedProjectTemplate; error?: string }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Vui lòng đăng nhập để sử dụng tính năng này." };
  }

  const file = formData.get("file") as File | null;
  if (!file || file.size === 0) {
    return { error: "Vui lòng chọn một file Word (.docx) hoặc Text (.txt)." };
  }

  if (file.size > 10 * 1024 * 1024) {
    return { error: "Dung lượng file tối đa 10MB." };
  }

  try {
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    const rawText = await extractTextFromFileBuffer(buffer, file.name);

    if (!rawText || rawText.trim().length === 0) {
      return { error: "Không thể đọc nội dung văn bản từ file." };
    }

    const aiResult = await generateProjectTemplateWithAi(rawText);
    if ("error" in aiResult) {
      return { error: aiResult.error };
    }

    return { data: aiResult };
  } catch (err: any) {
    return { error: `Lỗi xử lý file: ${err?.message || String(err)}` };
  }
}

/**
 * Server action nạp và phân tích file mẫu có sẵn: docs/PL II_Noi dung cong viec trien khai du an.docx
 */
export async function loadSamplePl2TemplateAction(): Promise<{
  data?: GeneratedProjectTemplate;
  error?: string;
}> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Vui lòng đăng nhập để sử dụng tính năng này." };
  }

  const filePath = path.join(
    process.cwd(),
    "docs/PL II_Noi dung cong viec trien khai du an.docx",
  );

  if (!fs.existsSync(filePath)) {
    return { error: "Không tìm thấy file mẫu Phụ lục II trên máy chủ." };
  }

  try {
    const buffer = fs.readFileSync(filePath);
    const rawText = await extractTextFromFileBuffer(
      buffer,
      "PL II_Noi dung cong viec trien khai du an.docx",
    );

    const aiResult = await generateProjectTemplateWithAi(rawText);
    if ("error" in aiResult) {
      return { error: aiResult.error };
    }

    return { data: aiResult };
  } catch (err: any) {
    return { error: `Lỗi phân tích file mẫu: ${err?.message || String(err)}` };
  }
}
