import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { ProjectTemplateForm } from "@/components/project-templates/project-template-form";
import { createProjectTemplateAction } from "@/app/(dashboard)/project-templates/actions";
import type { Role } from "@/lib/constants/roles";

export default async function NewProjectTemplatePage() {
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
  if (role !== "admin" && role !== "pm") {
    redirect("/project-templates");
  }

  return (
    <ProjectTemplateForm
      title="Tạo Mẫu Quy trình Dự án mới"
      action={createProjectTemplateAction}
    />
  );
}
