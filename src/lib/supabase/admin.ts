import { createClient as createSupabaseClient } from "@supabase/supabase-js";

/**
 * Client dùng service-role key — bỏ qua RLS.
 * CHỈ import trong route handler / server action chạy trên server.
 * TUYỆT ĐỐI không import file này trong component render ở client.
 */
export function createAdminClient() {
  return createSupabaseClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } },
  );
}
