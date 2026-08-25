"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { createProjectFromTemplates, getDefaultOrgId } from "@/lib/data/projects";
import { createProjectSchema } from "@/lib/validators/project.schema";

export interface ActionState {
  error: string | null;
}

/**
 * Tạo mã dự án tự động: Viettel_[Đối tác]_[Năm]_[Số thứ tự 2 chữ số]
 * Ví dụ: Viettel_FPT_2026_01
 */
async function generateProjectCode(
  supabase: Awaited<ReturnType<typeof createClient>>,
  partnerName: string | undefined,
  plannedStart: string | undefined,
): Promise<string> {
  // Rút gọn tên đối tác: bỏ dấu, viết hoa, thay khoảng trắng bằng ""
  const partnerSlug = (partnerName || "NoPartner")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "") // bỏ dấu tiếng Việt
    .replace(/[đĐ]/g, "D")
    .replace(/[^a-zA-Z0-9]/g, "") // chỉ giữ alphanumeric
    .toUpperCase()
    || "NOPARTNER";

  const year = plannedStart
    ? new Date(plannedStart).getFullYear()
    : new Date().getFullYear();

  const prefix = `Viettel_${partnerSlug}_${year}_`;

  // Đếm số project đã có cùng prefix để xác định số thứ tự tiếp theo
  const { count } = await supabase
    .from("projects")
    .select("id", { count: "exact", head: true })
    .like("code", `${prefix}%`);

  const seq = String((count ?? 0) + 1).padStart(2, "0");
  return `${prefix}${seq}`;
}

export async function createProjectAction(
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const parsed = createProjectSchema.safeParse({
    name: formData.get("name"),
    partnerName: formData.get("partnerName"),
    plannedStart: formData.get("plannedStart"),
    plannedEnd: formData.get("plannedEnd"),
    projectTemplateId: formData.get("projectTemplateId") || undefined,
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dữ liệu không hợp lệ." };
  }

  const orgId = await getDefaultOrgId(supabase);
  if (!orgId) {
    return {
      error: "Chưa có tổ chức (organization) trong hệ thống — kiểm tra lại migration.",
    };
  }

  const code = await generateProjectCode(supabase, parsed.data.partnerName, parsed.data.plannedStart);

  const result = await createProjectFromTemplates(supabase, {
    ...parsed.data,
    code,
    pmId: user.id,
    orgId,
  });

  if ("error" in result) {
    return { error: result.error };
  }

  revalidatePath("/projects");
  redirect(`/projects/${result.projectId}`);
}
