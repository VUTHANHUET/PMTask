import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { LogoutButton } from "@/components/layout/logout-button";
import { Sidebar } from "@/components/layout/sidebar";
import { AssistantChatWidget } from "@/components/assistant/assistant-chat-widget";
import { UserAvatar } from "@/components/ui/user-avatar";
import { canAccessSettings } from "@/lib/auth/permissions";

export default async function DashboardLayout({
  children,
}: {
  children: ReactNode;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  // .single() không throw khi chưa có bảng/hàng (vd trước khi chạy migration) — chỉ trả error.
  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name, role, avatar_url")
    .eq("id", user.id)
    .single();

  return (
    <div className="flex h-screen overflow-hidden bg-surface">
      <Sidebar showSettings={canAccessSettings(profile?.role ?? "member")} />
      <div className="flex flex-1 flex-col h-full min-w-0 overflow-hidden">
        <header className="sticky top-0 z-30 shrink-0 flex items-center justify-end border-b border-gray-3 bg-white px-6 py-3.5 shadow-2xs">
          <div className="flex items-center gap-4 text-sm text-gray-1">
            <a href="/profile" className="flex items-center gap-2 hover:text-viettel-red transition-colors group">
              <UserAvatar
                name={profile?.full_name ?? user.email}
                avatarUrl={profile?.avatar_url}
                size="sm"
                className="group-hover:ring-2 group-hover:ring-viettel-red/30 transition-all"
              />
              <span className="font-medium text-ink group-hover:text-viettel-red">
                {profile?.full_name ?? user.email}
              </span>
            </a>
            <LogoutButton />
          </div>
        </header>
        <main className="flex-1 overflow-y-auto p-6">{children}</main>
        <AssistantChatWidget />
      </div>
    </div>
  );
}
