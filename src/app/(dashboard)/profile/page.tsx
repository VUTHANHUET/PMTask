import { redirect } from "next/navigation";
import { User, KeyRound, Camera } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { Card, SectionHeader } from "@/components/ui";
import { ProfileForm } from "@/components/profile/profile-form";
import { ChangePasswordForm } from "@/components/profile/change-password-form";
import { AvatarUploadForm } from "@/components/profile/avatar-upload-form";
import { updateProfileAction, updatePasswordAction } from "./actions";

export default async function ProfilePage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name, email, department, phone, role, avatar_url")
    .eq("id", user.id)
    .single();

  if (!profile) redirect("/login");

  return (
    <div className="mx-auto flex max-w-xl flex-col gap-6">
      <h1 className="text-xl font-bold text-ink">Thông tin cá nhân</h1>

      <Card>
        <SectionHeader icon={Camera} title="Ảnh đại diện" />
        <AvatarUploadForm
          currentAvatarUrl={profile.avatar_url}
          fullName={profile.full_name}
        />
      </Card>

      <Card>
        <SectionHeader icon={User} title="Hồ sơ" />
        <ProfileForm
          fullName={profile.full_name}
          email={profile.email}
          department={profile.department}
          phone={profile.phone}
          role={profile.role}
          updateAction={updateProfileAction}
        />
      </Card>

      <Card>
        <SectionHeader icon={KeyRound} title="Đổi mật khẩu" />
        <ChangePasswordForm action={updatePasswordAction} />
      </Card>
    </div>
  );
}
