import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";

/**
 * Supabase client dùng trong Server Component / Server Action / Route Handler.
 * `setAll` có thể throw khi gọi từ Server Component thuần (không được set cookie) —
 * bỏ qua an toàn vì `middleware.ts` đã lo việc refresh session.
 */
export async function createClient() {
  const cookieStore = await cookies();

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options),
            );
          } catch {
            // Gọi từ Server Component — an toàn để bỏ qua, xem middleware.ts.
          }
        },
      },
    },
  );
}
