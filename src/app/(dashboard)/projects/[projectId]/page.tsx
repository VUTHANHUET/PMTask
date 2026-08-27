import Link from "next/link";
import { FolderKanban, Table2, LayoutGrid, Trash2 } from "lucide-react";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getProjectDetail, listProjectTeammates } from "@/lib/data/projects";
import { canManageProject, canUpdateTaskStatus } from "@/lib/auth/permissions";
import { cn } from "@/lib/utils/cn";
import { getPhaseIcon } from "@/lib/utils/phase-icon";
import { Card, SectionHeader, ConfirmDeleteButton } from "@/components/ui";
import { AssigneeHoverPreview } from "@/components/ui/assignee-hover-preview";
import { ProgressBar } from "@/components/projects/progress-bar";
import { AddMemberForm } from "@/components/projects/add-member-form";
import { MemberWorkloadList } from "@/components/projects/member-workload-list";
import { AddTaskForm } from "@/components/projects/add-task-form";
import { computeMemberWorkloads } from "@/lib/utils/workload";
import { TaskStatusBadge, TASK_ROW_ACCENT } from "@/components/tasks/task-status-badge";
import { TaskStatusSelect } from "@/components/tasks/task-status-select";
import { TaskAssigneeSelect } from "@/components/tasks/task-assignee-select";
import { ContactTooltip } from "@/components/tasks/contact-tooltip";
import { GanttChart } from "@/components/tasks/gantt-chart";
import { KanbanBoard } from "@/components/tasks/kanban-board";
import { ExportExcelButton } from "@/components/projects/export-excel-button";
import { TaskPriorityBadge } from "@/components/tasks/task-priority-badge";
import { TaskPrioritySelect } from "@/components/tasks/task-priority-select";
import { TaskDepartmentSelect } from "@/components/tasks/task-department-select";
import { TaskDeadlineSelect } from "@/components/tasks/task-deadline-select";
import {
  updateTaskStatusAction,
  updateTaskPriorityAction,
  updateTaskDepartmentAction,
  updateTaskScheduleAction,
  updateTaskDeadlineAction,
  assignTaskAction,
  addMemberAction,
  searchMembersAction,
  addTaskAction,
  deleteTaskAction,
  deleteProjectAction,
} from "./actions";
import type { Role } from "@/lib/constants/roles";
import type { TaskPriority } from "@/lib/constants/task-priority";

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

  const [project, { data: profile }, teammates] = await Promise.all([
    getProjectDetail(supabase, projectId),
    supabase.from("profiles").select("role").eq("id", user.id).single(),
    listProjectTeammates(supabase, projectId),
  ]);

  if (!project) notFound();

  const role = (profile?.role ?? "member") as Role;
  const isProjectPm = role === "pm" && project.pmId === user.id;
  const canManage = canManageProject(role, isProjectPm);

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
      canEdit: canUpdateTaskStatus(role, isProjectPm, task.assigneeId === user.id),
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
              {canManage && (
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
          <MemberWorkloadList members={memberWorkloads} />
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

            {phase.tasks.length === 0 ? (
              <p className="text-sm text-gray-2">Chưa có task.</p>
            ) : (
              <>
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

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm border-collapse">
                    <thead>
                      <tr className="border-b border-gray-3 text-xs font-semibold text-gray-2">
                        <th className="min-w-[200px] py-2.5 pl-3 pr-3">Đầu việc</th>
                        <th className="min-w-[140px] py-2.5 px-3 whitespace-nowrap">Đơn vị chủ trì</th>
                        <th className="w-[145px] py-2.5 px-2 whitespace-nowrap">Người phụ trách</th>
                        <th className="w-[130px] py-2.5 px-2 whitespace-nowrap">Hạn</th>
                        <th className="w-[115px] py-2.5 px-2 whitespace-nowrap">Ưu tiên</th>
                        <th className="w-[135px] py-2.5 px-2 whitespace-nowrap">Trạng thái</th>
                        {canManage && <th className="w-10 py-2.5 pr-3" />}
                      </tr>
                    </thead>
                    <tbody>
                      {phase.tasks.map((task) => {
                        const isAssignee = task.assigneeId === user.id;
                        const canEditStatus = canUpdateTaskStatus(role, isProjectPm, isAssignee);

                        return (
                          <tr
                            key={task.id}
                            className={cn(
                              "border-b border-l-4 border-gray-3/60 last:border-b-0",
                              TASK_ROW_ACCENT[task.effectiveStatus],
                            )}
                          >
                            <td className="py-2.5 pl-3 pr-3 font-medium text-ink">
                              <ContactTooltip
                                contacts={task.contacts}
                              >
                                <Link
                                  href={`/projects/${project.id}/tasks/${task.id}`}
                                  className="hover:text-viettel-red hover:underline"
                                >
                                  {task.title}
                                </Link>
                              </ContactTooltip>
                            </td>
                            <td className="py-2.5 px-3 text-xs font-medium text-gray-1 whitespace-nowrap">
                              <TaskDepartmentSelect
                                department={task.department}
                                canEdit={canManage}
                                onChange={updateTaskDepartmentAction.bind(null, task.id, project.id)}
                              />
                            </td>
                            <td className="py-2.5 px-2 text-gray-1">
                              <AssigneeHoverPreview
                                name={task.assigneeName}
                                avatarUrl={task.assigneeAvatarUrl}
                                department={task.assigneeDepartment}
                                role={task.assigneeRole}
                              >
                                {canManage ? (
                                  <TaskAssigneeSelect
                                    assigneeId={task.assigneeId}
                                    teammates={teammates}
                                    onChange={assignTaskAction.bind(null, task.id, project.id)}
                                  />
                                ) : (
                                  <span className="text-xs font-medium text-ink hover:text-viettel-red transition-colors cursor-pointer">
                                    {task.assigneeName ?? "Chưa gán"}
                                  </span>
                                )}
                              </AssigneeHoverPreview>
                            </td>
                            <td className="py-2.5 px-2 text-gray-1">
                              {canManage ? (
                                <TaskDeadlineSelect
                                  deadline={task.deadline}
                                  onChange={updateTaskDeadlineAction.bind(
                                    null,
                                    task.id,
                                    project.id,
                                  )}
                                />
                              ) : (
                                task.deadline
                                  ? new Date(task.deadline).toLocaleDateString("vi-VN")
                                  : "—"
                              )}
                            </td>
                            <td className="py-2.5 px-2">
                              {canManage ? (
                                <TaskPrioritySelect
                                  priority={task.priority as TaskPriority}
                                  onChange={updateTaskPriorityAction.bind(
                                    null,
                                    task.id,
                                    project.id,
                                  )}
                                />
                              ) : (
                                <TaskPriorityBadge priority={task.priority as TaskPriority} />
                              )}
                            </td>
                            <td className="py-2.5 px-2">
                              {canEditStatus ? (
                                <TaskStatusSelect
                                  status={task.effectiveStatus}
                                  onChange={updateTaskStatusAction.bind(
                                    null,
                                    task.id,
                                    project.id,
                                  )}
                                />
                              ) : (
                                <TaskStatusBadge status={task.effectiveStatus} />
                              )}
                            </td>
                            {canManage && (
                              <td className="py-2.5 pr-3 text-right">
                                <ConfirmDeleteButton
                                  confirmMessage={`Xoá task "${task.title}"?`}
                                  action={deleteTaskAction.bind(null, task.id, project.id)}
                                  label=""
                                  className="!p-1"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </ConfirmDeleteButton>
                              </td>
                            )}
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </>
            )}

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
