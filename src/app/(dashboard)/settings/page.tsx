import { redirect } from "next/navigation";
import { Settings, Sparkles } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { listSettings } from "@/lib/data/settings";
import { Card, SectionHeader } from "@/components/ui";
import { AiKeyForm } from "@/components/settings/ai-key-form";
import { saveApiKeyAction, deleteApiKeyAction } from "./actions";
import { canAccessSettings } from "@/lib/auth/permissions";
import type { Role } from "@/lib/constants/roles";

const AI_PROVIDERS = [
  { key: "gemini_api_key" as const, label: "Google Gemini", description: "Lấy key tại aistudio.google.com/apikey" },
  { key: "openai_api_key" as const, label: "OpenAI", description: "Lấy key tại platform.openai.com/api-keys" },
];

import { listAllUsers } from "@/lib/data/users";
import { UserManagementCard } from "@/components/settings/user-management-card";

export default async function SettingsPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  const role = (profile?.role ?? "member") as Role;
  if (!canAccessSettings(role)) redirect("/");

  const [settings, allUsers] = await Promise.all([
    listSettings(supabase),
    listAllUsers(supabase),
  ]);

  const settingsMap = new Map(settings.map((s) => [s.key, s.value]));
  const isAdmin = role === "admin";

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-6">
      <h1 className="text-xl font-bold text-ink">Cài đặt & Quản trị hệ thống</h1>

      {/* Quản lý người dùng & Phân quyền */}
      <UserManagementCard
        users={allUsers}
        currentUserId={user.id}
        isAdminCaller={isAdmin}
      />

      <Card>
        <SectionHeader
          icon={Sparkles}
          title="Tích hợp AI"
          subtitle="Cấu hình API key để sử dụng tính năng tạo văn bản tự động & Trợ lý AI"
        />

        <div className="flex flex-col gap-4">
          {AI_PROVIDERS.map((provider) => (
            <AiKeyForm
              key={provider.key}
              settingKey={provider.key}
              label={provider.label}
              currentValue={settingsMap.get(provider.key) ?? null}
              saveAction={saveApiKeyAction}
              deleteAction={deleteApiKeyAction}
            />
          ))}
        </div>

        <p className="mt-4 text-xs text-gray-2">
          API key được lưu bảo mật trên máy chủ, chỉ admin có quyền xem và chỉnh sửa.
        </p>
      </Card>
    </div>
  );
}
