import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getProjectTemplateDetail } from "@/lib/data/project-templates";
import { ProjectTemplateForm } from "@/components/project-templates/project-template-form";
import { updateProjectTemplateAction } from "@/app/(dashboard)/project-templates/actions";
import type { Role } from "@/lib/constants/roles";

export default async function EditProjectTemplatePage({
  params,
}: {
  params: Promise<{ templateId: string }>;
}) {
  const { templateId } = await params;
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

  const template = await getProjectTemplateDetail(supabase, templateId);
  if (!template) notFound();

  const boundUpdateAction = updateProjectTemplateAction.bind(null, templateId);

  return (
    <ProjectTemplateForm
      title={`Chỉnh sửa: ${template.name}`}
      initialData={template}
      action={boundUpdateAction}
    />
  );
}
