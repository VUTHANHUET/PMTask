"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { upsertSetting, deleteSetting, type SettingKey } from "@/lib/data/settings";

export interface SettingsActionState {
  error: string | null;
  success: boolean;
}

export async function saveApiKeyAction(
  key: SettingKey,
  _prevState: SettingsActionState,
  formData: FormData,
): Promise<SettingsActionState> {
  const value = (formData.get("value") as string)?.trim();
  if (!value) return { error: "Vui lòng nhập API key.", success: false };

  const supabase = await createClient();
  const { error } = await upsertSetting(supabase, key, value);
  if (error) return { error, success: false };

  revalidatePath("/settings");
  return { error: null, success: true };
}

export async function deleteApiKeyAction(key: SettingKey) {
  const supabase = await createClient();
  await deleteSetting(supabase, key);
  revalidatePath("/settings");
}

import { updateUserRole } from "@/lib/data/users";
import type { Role } from "@/lib/constants/roles";

export async function updateUserRoleAction(
  targetUserId: string,
  newRole: Role,
): Promise<{ error: string | null }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Chưa đăng nhập." };

  const { data: callerProfile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

   if (callerProfile?.role !== "admin") {
    return { error: "Chỉ Quản trị viên hệ thống (Admin) mới có quyền phân quyền người dùng." };
  }

  if (targetUserId === user.id) {
    return { error: "Bạn không thể thay đổi quyền của chính mình." };
  }

  const { error } = await updateUserRole(supabase, targetUserId, newRole);
  if (error) return { error };

  revalidatePath("/settings");
  revalidatePath("/profile");
  revalidatePath("/projects");
  return { error: null };
}
