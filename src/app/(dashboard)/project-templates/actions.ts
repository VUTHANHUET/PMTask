"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import {
  createProjectTemplate,
  updateProjectTemplate,
  deleteProjectTemplate,
  type CreateProjectTemplateInput,
} from "@/lib/data/project-templates";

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
