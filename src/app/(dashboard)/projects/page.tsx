import Link from "next/link";
import { FolderKanban } from "lucide-react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { listProjects } from "@/lib/data/projects";
import { canCreateProject } from "@/lib/auth/permissions";
import { Button, Card, SectionHeader } from "@/components/ui";
import { ProjectCard } from "@/components/projects/project-card";
import type { Role } from "@/lib/constants/roles";

export default async function ProjectsPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const [{ data: profile }, projects] = await Promise.all([
    supabase.from("profiles").select("role").eq("id", user.id).single(),
    listProjects(supabase),
  ]);

  const role = (profile?.role ?? "member") as Role;

  return (
    <div className="mx-auto max-w-4xl">
      <SectionHeader
        icon={FolderKanban}
        title="Dự án"
        right={
          canCreateProject(role) && (
            <Link href="/projects/new">
              <Button>+ Tạo dự án</Button>
            </Link>
          )
        }
      />

      {projects.length === 0 ? (
        <Card className="text-center text-sm text-gray-2">
          Chưa có dự án nào.
          {canCreateProject(role) && ' Bấm "Tạo dự án" để bắt đầu.'}
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {projects.map((project) => (
            <ProjectCard key={project.id} project={project} />
          ))}
        </div>
      )}
    </div>
  );
}
