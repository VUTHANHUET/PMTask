import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

/**
 * Exchange code lấy session — dùng chung cho link xác nhận email (Giai đoạn 1)
 * và OAuth Google (Giai đoạn 4).
 */
export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const next = searchParams.get("next") ?? "/";

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      return NextResponse.redirect(`${origin}${next}`);
    }
  }

  return NextResponse.redirect(`${origin}/login?error=auth_callback_failed`);
}
