import { redirect } from "next/navigation";
import { FolderArchive } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { listDocumentTemplates } from "@/lib/data/document-templates";
import { canManageTemplates } from "@/lib/auth/permissions";
import { SectionHeader } from "@/components/ui";
import { TemplateUploadForm } from "@/components/templates/template-upload-form";
import { TemplateList } from "@/components/templates/template-list";
import { deleteTemplateAction } from "./actions";
import type { Role } from "@/lib/constants/roles";

export const metadata = {
  title: "Thư viện Mẫu biểu & Phụ lục — PMTask",
  description: "Kho lưu trữ và quản lý mẫu biểu, biên bản, phụ lục kỹ thuật chuẩn Viettel Networks",
};

export default async function TemplatesPage() {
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
  const canManage = canManageTemplates(role);

  const templates = await listDocumentTemplates(supabase);

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6">
      <SectionHeader
        icon={FolderArchive}
        title="Thư viện Mẫu biểu & Phụ lục"
        subtitle="Kho lưu trữ mẫu biểu chuẩn (biên bản, tờ trình, phụ lục kỹ thuật, CR/MOP)"
        right={canManage ? <TemplateUploadForm /> : undefined}
      />

      <TemplateList
        templates={templates}
        canManage={canManage}
        deleteAction={deleteTemplateAction}
      />
    </div>
  );
}
