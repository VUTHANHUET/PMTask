import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { listProjectTemplates } from "@/lib/data/project-templates";
import { ProjectTemplateList } from "@/components/project-templates/project-template-list";
import type { Role } from "@/lib/constants/roles";

export default async function ProjectTemplatesPage() {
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
  const canManage = role === "admin" || role === "pm";

  const templates = await listProjectTemplates(supabase);

  return <ProjectTemplateList templates={templates} canManage={canManage} />;
}
