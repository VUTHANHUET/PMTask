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
