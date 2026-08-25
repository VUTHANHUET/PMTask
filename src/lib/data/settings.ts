import type { SupabaseClient } from "@supabase/supabase-js";

export type SettingKey = "gemini_api_key" | "openai_api_key";

export interface AppSetting {
  key: SettingKey;
  value: string;
  updatedAt: string;
}

/** Lấy tất cả settings (chỉ admin, RLS chặn). */
export async function listSettings(
  supabase: SupabaseClient,
): Promise<AppSetting[]> {
  const { data } = await supabase
    .from("app_settings")
    .select("key, value, updated_at")
    .order("key");

  return (data ?? []).map((s) => ({
    key: s.key as SettingKey,
    value: s.value,
    updatedAt: s.updated_at,
  }));
}

/** Lấy 1 setting theo key. */
export async function getSetting(
  supabase: SupabaseClient,
  key: SettingKey,
): Promise<string | null> {
  const { data } = await supabase
    .from("app_settings")
    .select("value")
    .eq("key", key)
    .single();

  return data?.value || null;
}

/** Upsert 1 setting. */
export async function upsertSetting(
  supabase: SupabaseClient,
  key: SettingKey,
  value: string,
): Promise<{ error: string | null }> {
  const { error } = await supabase
    .from("app_settings")
    .upsert({ key, value }, { onConflict: "key" });

  return { error: error?.message ?? null };
}

/** Xoá 1 setting. */
export async function deleteSetting(
  supabase: SupabaseClient,
  key: SettingKey,
): Promise<{ error: string | null }> {
  const { error } = await supabase
    .from("app_settings")
    .delete()
    .eq("key", key);

  return { error: error?.message ?? null };
}

/** Kiểm tra đã cấu hình AI key chưa (dùng ở UI để ẩn/hiện nút tạo văn bản). */
export async function hasAiKey(supabase: SupabaseClient): Promise<boolean> {
  const gemini = await getSetting(supabase, "gemini_api_key");
  if (gemini) return true;
  const openai = await getSetting(supabase, "openai_api_key");
  return !!openai;
}
