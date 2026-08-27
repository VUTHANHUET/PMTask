import Link from "next/link";
import { ClipboardList, Users, MessageSquare, ListTree, Paperclip } from "lucide-react";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getTaskDetail, listSubtasks } from "@/lib/data/tasks";
import { listComments } from "@/lib/data/comments";
import { listAttachments } from "@/lib/data/attachments";
import { listProjectTeammates, getProjectSubPmIds } from "@/lib/data/projects";
import { listDocumentTemplates } from "@/lib/data/document-templates";
import {
  canManageProject,
  canUpdateTaskStatus,
  canCreateSubtask,
} from "@/lib/auth/permissions";
import { Card, SectionHeader, ConfirmDeleteButton } from "@/components/ui";
import { UserAvatar } from "@/components/ui/user-avatar";
import { AssigneeHoverPreview } from "@/components/ui/assignee-hover-preview";
import { TaskStatusBadge } from "@/components/tasks/task-status-badge";
import { TaskStatusSelect } from "@/components/tasks/task-status-select";
import { TaskAssigneeSelect } from "@/components/tasks/task-assignee-select";
import { TaskDepartmentSelect } from "@/components/tasks/task-department-select";
import { TaskContactForm } from "@/components/tasks/task-contact-form";
import { TaskScheduleForm } from "@/components/tasks/task-schedule-form";
import { AddSubtaskForm } from "@/components/tasks/add-subtask-form";
import { CommentThread } from "@/components/tasks/comment-thread";
import { TaskAttachments } from "@/components/tasks/task-attachments";
import { GeneratePdfButton } from "@/components/tasks/generate-pdf-button";
import {
  updateTaskStatusAction,
  updateTaskDepartmentAction,
  updateSubtaskStatusAction,
  assignTaskAction,
  assignSubtaskAction,
  upsertContactAction,
  deleteContactAction,
  updateScheduleAction,
  addSubtaskAction,
  deleteTaskAction,
  deleteSubtaskAction,
  addCommentAction,
  uploadAttachmentAction,
  deleteAttachmentAction,
} from "./actions";
import type { Role } from "@/lib/constants/roles";

export default async function TaskDetailPage({
  params,
}: {
  params: Promise<{ projectId: string; taskId: string }>;
}) {
  const { projectId, taskId } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const [task, { data: profile }, teammates, comments, subPmIds] = await Promise.all([
    getTaskDetail(supabase, taskId),
    supabase.from("profiles").select("role").eq("id", user.id).single(),
    listProjectTeammates(supabase, projectId),
    listComments(supabase, taskId, projectId),
    getProjectSubPmIds(supabase, projectId),
  ]);

  if (!task || task.projectId !== projectId) notFound();

  const [subtasks, attachments, uploadedTemplates] = await Promise.all([
    listSubtasks(supabase, task.id, projectId),
    listAttachments(supabase, task.id),
    listDocumentTemplates(supabase),
  ]);

  const role = (profile?.role ?? "member") as Role;
  const isProjectPm = role === "pm" && task.projectPmId === user.id;
  const isSystemAdmin = role === "admin";
  const isSubPm = subPmIds.includes(user.id);
  const canManage = canManageProject(role, isProjectPm) || isSubPm;
  const canDeleteTask = isSystemAdmin || (role === "pm" && isProjectPm); // Sub-PM cannot delete task
  const isAssignee = task.assigneeId === user.id;
  const canEditStatus = canUpdateTaskStatus(role, isProjectPm, isAssignee) || isSubPm;
  const canAddSubtask = canCreateSubtask(role, isProjectPm, isAssignee) || isSubPm;

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      <div className="text-sm text-gray-2">
        <Link
          href={`/projects/${projectId}`}
          className="hover:text-viettel-red hover:underline"
        >
          {task.projectName}
        </Link>
        {" / "}
        {task.phaseName}
      </div>

      <Card>
        <SectionHeader
          icon={ClipboardList}
          title={task.title}
          right={
            <div className="flex items-center gap-2">
              {canEditStatus ? (
                <TaskStatusSelect
                  status={task.effectiveStatus}
                  onChange={updateTaskStatusAction.bind(null, task.id, projectId)}
                />
              ) : (
                <TaskStatusBadge status={task.effectiveStatus} />
              )}
              {canDeleteTask && (
                <ConfirmDeleteButton
                  confirmMessage={`Xoá task "${task.title}"? Không thể hoàn tác.`}
                  action={deleteTaskAction.bind(null, task.id, projectId)}
                />
              )}
            </div>
          }
        />

        {task.description && (
          <p className="mb-4 text-sm text-gray-1">{task.description}</p>
        )}

        <dl className="mb-4 grid grid-cols-2 gap-4 text-sm">
          <div>
            <dt className="mb-1 text-gray-2">Đơn vị chủ trì</dt>
            <dd className="text-ink">
              <TaskDepartmentSelect
                department={task.department}
                canEdit={canManage}
                onChange={updateTaskDepartmentAction.bind(null, task.id, projectId)}
              />
            </dd>
          </div>
          <div className="col-span-2">
            <dt className="mb-1.5 text-gray-2">Người phụ trách</dt>
            <dd className="text-ink">
              {(() => {
                const currentAssignee = teammates.find((t) => t.id === task.assigneeId);
                return (
                  <AssigneeHoverPreview
                    name={task.assigneeName}
                    avatarUrl={currentAssignee?.avatarUrl}
                    department={task.department}
                    role={currentAssignee?.role}
                  >
                    <div className="flex items-center gap-2.5">
                      {task.assigneeId && (
                        <UserAvatar
                          name={task.assigneeName}
                          avatarUrl={currentAssignee?.avatarUrl}
                          size="sm"
                          className="ring-1 ring-gray-3"
                        />
                      )}
                      {canManage ? (
                        <TaskAssigneeSelect
                          assigneeId={task.assigneeId}
                          teammates={teammates}
                          onChange={assignTaskAction.bind(null, task.id, projectId)}
                        />
                      ) : (
                        <span className="font-medium text-ink hover:text-viettel-red transition-colors cursor-pointer">
                          {task.assigneeName ?? "Chưa gán"}
                        </span>
                      )}
                    </div>
                  </AssigneeHoverPreview>
                );
              })()}
            </dd>
          </div>
        </dl>

        <div className="border-t border-gray-3/60 pt-4">
          <p className="mb-2 text-xs font-medium text-gray-2">Lịch trình (dùng để vẽ Gantt)</p>
          {canManage ? (
            <TaskScheduleForm
              plannedStart={task.plannedStart}
              deadline={task.deadline}
              action={updateScheduleAction.bind(null, task.id, projectId)}
            />
          ) : (
            <p className="text-sm text-ink">
              {task.plannedStart
                ? new Date(task.plannedStart).toLocaleDateString("vi-VN")
                : "Chưa đặt ngày bắt đầu"}
              {" → "}
              {task.deadline ? new Date(task.deadline).toLocaleDateString("vi-VN") : "Chưa có hạn"}
            </p>
          )}
        </div>
      </Card>

      <Card>
        <SectionHeader icon={Users} title="Đầu mối phối hợp" />
        {canManage ? (
          <TaskContactForm
            contacts={task.contacts}
            taskId={task.id}
            projectId={projectId}
            upsertAction={upsertContactAction}
            deleteAction={deleteContactAction}
          />
        ) : task.contacts.length > 0 ? (
          <div className="flex flex-col gap-2">
            {task.contacts.map((c) => (
              <div key={c.id} className="text-sm">
                <span className="font-medium text-ink">{c.contactName}</span>
                {c.organization && <span className="text-gray-1"> — {c.organization}</span>}
                {c.contactInfo && <span className="text-gray-2"> · {c.contactInfo}</span>}
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-gray-2">Chưa có đầu mối phối hợp.</p>
        )}
      </Card>

      <Card>
        <SectionHeader icon={Paperclip} title="File đính kèm" subtitle="Biên bản, tờ trình, tài liệu mẫu" />
        <TaskAttachments
          attachments={attachments}
          taskId={task.id}
          projectId={projectId}
          canUpload={canManage || isAssignee}
          canDelete={canManage}
          uploadAction={uploadAttachmentAction}
          deleteAction={deleteAttachmentAction}
          downloadUrl={`/api/projects/${projectId}/attachments/download`}
        />
        <div className="mt-4 border-t border-gray-3/60 pt-4">
          <GeneratePdfButton
            projectId={projectId}
            taskId={task.id}
            taskTitle={task.title}
            uploadedTemplates={uploadedTemplates}
          />
        </div>
      </Card>

      <Card>
        <SectionHeader
          icon={ListTree}
          title="Task con"
          subtitle="Người phụ trách tự chia nhỏ để theo dõi tiến độ chi tiết"
        />

        {subtasks.length === 0 ? (
          <p className="mb-4 text-sm text-gray-2">Chưa có task con.</p>
        ) : (
          <ul className="mb-4 flex flex-col gap-2">
            {subtasks.map((st) => {
              const canManageSubtask = canManage || st.assigneeId === user.id;
              return (
                <li
                  key={st.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-md bg-surface p-2.5 text-sm"
                >
                  <span className="text-ink">{st.title}</span>
                  <div className="flex items-center gap-2">
                    {canManage ? (
                      <TaskAssigneeSelect
                        assigneeId={st.assigneeId}
                        teammates={teammates}
                        onChange={assignSubtaskAction.bind(null, st.id, task.id, projectId)}
                      />
                    ) : (
                      <span className="text-xs text-gray-2">
                        {st.assigneeName ?? "Chưa gán"}
                      </span>
                    )}
                    {canManageSubtask ? (
                      <TaskStatusSelect
                        status={st.effectiveStatus}
                        onChange={updateSubtaskStatusAction.bind(
                          null,
                          st.id,
                          task.id,
                          projectId,
                        )}
                      />
                    ) : (
                      <TaskStatusBadge status={st.effectiveStatus} />
                    )}
                    {canManageSubtask && (
                      <ConfirmDeleteButton
                        confirmMessage={`Xoá task con "${st.title}"?`}
                        action={deleteSubtaskAction.bind(null, st.id, task.id, projectId)}
                      />
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}

        {canAddSubtask && (
          <AddSubtaskForm
            resetKey={subtasks.length}
            action={addSubtaskAction.bind(null, task.id, task.phaseId, projectId)}
          />
        )}
      </Card>

      <Card>
        <SectionHeader icon={MessageSquare} title="Bình luận & vướng mắc" />
        <CommentThread
          comments={comments}
          action={addCommentAction.bind(null, task.id, projectId)}
        />
      </Card>
    </div>
  );
}
