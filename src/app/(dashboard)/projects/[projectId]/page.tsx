import Link from "next/link";
import { FolderKanban, Table2, LayoutGrid } from "lucide-react";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getProjectDetail, listProjectTeammates, getProjectSubPmIds } from "@/lib/data/projects";
import { canManageProject, canUpdateTaskStatus } from "@/lib/auth/permissions";
import { cn } from "@/lib/utils/cn";
import { getPhaseIcon } from "@/lib/utils/phase-icon";
import { Card, SectionHeader, ConfirmDeleteButton } from "@/components/ui";
import { ProgressBar } from "@/components/projects/progress-bar";
import { AddMemberForm } from "@/components/projects/add-member-form";
import { MemberWorkloadList } from "@/components/projects/member-workload-list";
import { AddTaskForm } from "@/components/projects/add-task-form";
import { computeMemberWorkloads } from "@/lib/utils/workload";
import { GanttChart } from "@/components/tasks/gantt-chart";
import { KanbanBoard } from "@/components/tasks/kanban-board";
import { ExportExcelButton } from "@/components/projects/export-excel-button";
import { PhaseTaskTable } from "@/components/tasks/phase-task-table";
import {
  updateTaskStatusAction,
  addMemberAction,
  searchMembersAction,
  addTaskAction,
  deleteProjectAction,
} from "./actions";
import type { Role } from "@/lib/constants/roles";

export default async function ProjectDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ projectId: string }>;
  searchParams: Promise<{ view?: string }>;
}) {
  const { projectId } = await params;
  const { view } = await searchParams;
  const isKanban = view === "kanban";
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const [project, { data: profile }, teammates, subPmIds] = await Promise.all([
    getProjectDetail(supabase, projectId),
    supabase.from("profiles").select("role").eq("id", user.id).single(),
    listProjectTeammates(supabase, projectId),
    getProjectSubPmIds(supabase, projectId),
  ]);

  if (!project) notFound();

  const role = (profile?.role ?? "member") as Role;
  const isMainPm = project.pmId === user.id;
  const isSystemAdmin = role === "admin";
  const isSubPm = subPmIds.includes(user.id);

  // Phân quyền:
  // - canManageRoles: Chỉ Admin hoặc Trưởng DA (PM chính) mới có quyền gán Sub-PM
  // - canDeleteProject & canDeleteTasks: Chỉ Admin hoặc PM chính (Sub-PM không có quyền xoá)
  // - canManage: Admin, PM chính hoặc Sub-PM (được gán việc, thêm việc, sửa hạn, kéo thả sắp xếp)
  const canManageRoles = isSystemAdmin || (role === "pm" && isMainPm);
  const canDeleteProject = isSystemAdmin || (role === "pm" && isMainPm);
  const canDeleteTasks = isSystemAdmin || (role === "pm" && isMainPm);
  const canManage = canManageProject(role, isMainPm) || isSubPm;

  const allTasks = project.phases.flatMap((p) => p.tasks);
  const totalTasks = allTasks.length;
  const completedTasks = allTasks.filter((t) => t.status === "completed").length;
  const percent = totalTasks === 0 ? 0 : Math.round((completedTasks / totalTasks) * 100);

  const memberWorkloads = computeMemberWorkloads(
    teammates,
    allTasks.map((t) => ({ assigneeId: t.assigneeId, effectiveStatus: t.effectiveStatus })),
  );

  const kanbanPhases = project.phases.map((phase) => ({
    id: phase.id,
    name: phase.name,
    orderIndex: phase.orderIndex,
  }));

  const kanbanTasks = project.phases.flatMap((phase) =>
    phase.tasks.map((task) => ({
      id: task.id,
      title: task.title,
      phaseId: phase.id,
      department: task.department,
      assigneeName: task.assigneeName,
      deadline: task.deadline,
      status: task.status,
      effectiveStatus: task.effectiveStatus,
      contacts: task.contacts,
      canEdit: canUpdateTaskStatus(role, isMainPm, task.assigneeId === user.id) || isSubPm,
    })),
  );

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-6">
      <Card>
        <SectionHeader
          icon={FolderKanban}
          title={project.name}
          subtitle={[project.code, project.partnerName ? `Đối tác: ${project.partnerName}` : null].filter(Boolean).join(" · ") || undefined}
          right={
            <div className="flex items-center gap-2">
              <ExportExcelButton projectId={projectId} />
              <div className="flex items-center gap-1 rounded-md border border-gray-3 p-0.5 text-xs">
                <Link
                  href={`/projects/${projectId}`}
                  className={cn(
                    "flex items-center gap-1 rounded px-2 py-1",
                    !isKanban ? "bg-viettel-red text-white" : "text-gray-1 hover:bg-surface",
                  )}
                >
                  <Table2 className="h-3.5 w-3.5" />
                  Bảng
                </Link>
                <Link
                  href={`/projects/${projectId}?view=kanban`}
                  className={cn(
                    "flex items-center gap-1 rounded px-2 py-1",
                    isKanban ? "bg-viettel-red text-white" : "text-gray-1 hover:bg-surface",
                  )}
                >
                  <LayoutGrid className="h-3.5 w-3.5" />
                  Kanban
                </Link>
              </div>
              {canDeleteProject && (
                <ConfirmDeleteButton
                  label="Xoá dự án"
                  confirmMessage={`Xoá toàn bộ dự án "${project.name}" cùng mọi giai đoạn/task/bình luận bên trong? Không thể hoàn tác.`}
                  action={deleteProjectAction.bind(null, project.id)}
                />
              )}
            </div>
          }
        />
        <ProgressBar percent={percent} />
        <p className="mt-2 text-xs text-gray-2">
          {completedTasks}/{totalTasks} task hoàn thành ({percent}%)
        </p>

        {canManage && (
          <div className="mt-4 border-t border-gray-3/60 pt-4">
            <AddMemberForm
              action={addMemberAction.bind(null, project.id)}
              onSearch={searchMembersAction}
            />
          </div>
        )}

        <div className="mt-4 border-t border-gray-3/60 pt-4">
          <MemberWorkloadList
            members={memberWorkloads}
            projectId={project.id}
            projectPmId={project.pmId}
            canManageRoles={canManageRoles}
          />
        </div>
      </Card>

      {isKanban && (
        <KanbanBoard
          phases={kanbanPhases}
          tasks={kanbanTasks}
          projectId={project.id}
          onStatusChange={updateTaskStatusAction}
        />
      )}

      {!isKanban &&
        project.phases.map((phase) => {
        const phaseTotal = phase.tasks.length;
        const phaseCompleted = phase.tasks.filter((t) => t.status === "completed").length;

        return (
          <Card key={phase.id}>
            <SectionHeader
              icon={getPhaseIcon(phase.orderIndex)}
              title={phase.name}
              right={<span className="text-xs text-gray-2">{phaseCompleted}/{phaseTotal}</span>}
            />

            <div className="mb-4">
              <GanttChart
                tasks={phase.tasks.map((t) => ({
                  id: t.id,
                  title: t.title,
                  plannedStart: t.plannedStart,
                  deadline: t.deadline,
                  effectiveStatus: t.effectiveStatus,
                }))}
              />
            </div>

            <PhaseTaskTable
              phaseId={phase.id}
              projectId={project.id}
              tasks={phase.tasks}
              canManage={canManage}
              canDeleteTasks={canDeleteTasks}
              role={role}
              isProjectPm={isMainPm}
              currentUserId={user.id}
              teammates={teammates}
            />

            {canManage && (
              <AddTaskForm
                teammates={teammates}
                action={addTaskAction.bind(null, phase.id, project.id)}
              />
            )}
          </Card>
        );
      })}
    </div>
  );
}
