import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { canCreateProject } from "@/lib/auth/permissions";
import { listProjectTemplates } from "@/lib/data/project-templates";
import { NewProjectForm } from "@/components/projects/new-project-form";
import type { Role } from "@/lib/constants/roles";

export default async function NewProjectPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const [profileRes, templates] = await Promise.all([
    supabase.from("profiles").select("role").eq("id", user.id).single(),
    listProjectTemplates(supabase),
  ]);

  const role = (profileRes.data?.role ?? "member") as Role;
  if (!canCreateProject(role)) {
    redirect("/projects");
  }

  return (
    <div className="mx-auto max-w-2xl">
      <NewProjectForm templates={templates} />
    </div>
  );
}
