"use client";

import { useState, useEffect, useTransition } from "react";
import Link from "next/link";
import { GripVertical, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils/cn";
import { ContactTooltip } from "@/components/tasks/contact-tooltip";
import { AssigneeHoverPreview } from "@/components/ui/assignee-hover-preview";
import { UserAvatar } from "@/components/ui/user-avatar";
import { TaskStatusBadge, TASK_ROW_ACCENT } from "@/components/tasks/task-status-badge";
import { TaskStatusSelect } from "@/components/tasks/task-status-select";
import { TaskPriorityBadge } from "@/components/tasks/task-priority-badge";
import { TaskPrioritySelect } from "@/components/tasks/task-priority-select";
import { TaskDeadlineSelect } from "@/components/tasks/task-deadline-select";
import { TaskDepartmentSelect } from "@/components/tasks/task-department-select";
import { TaskAssigneeSelect } from "@/components/tasks/task-assignee-select";
import { canUpdateTaskStatus } from "@/lib/auth/permissions";
import type { TaskRow } from "@/lib/data/projects";
import type { Teammate } from "@/lib/data/projects";
import type { Role } from "@/lib/constants/roles";
import type { TaskStatus } from "@/lib/constants/task-status";
import type { TaskPriority } from "@/lib/constants/task-priority";

interface PhaseTaskTableProps {
  phaseId: string;
  projectId: string;
  tasks: TaskRow[];
  canManage: boolean;
  role: Role;
  isProjectPm: boolean;
  currentUserId: string;
  teammates: Teammate[];
  onStatusChange: (taskId: string, status: TaskStatus) => Promise<void> | void;
  onPriorityChange: (taskId: string, priority: TaskPriority) => Promise<void> | void;
  onDepartmentChange: (taskId: string, department: string | null) => Promise<void> | void;
  onAssigneeChange: (taskId: string, assigneeId: string | null) => Promise<void> | void;
  onDeadlineChange: (taskId: string, deadline: string | null) => Promise<void> | void;
  onDeleteTask: (taskId: string) => Promise<void> | void;
  onReorderTasks?: (phaseId: string, orderedTaskIds: string[]) => Promise<void> | void;
}

export function PhaseTaskTable({
  phaseId,
  projectId,
  tasks: initialTasks,
  canManage,
  role,
  isProjectPm,
  currentUserId,
  teammates,
  onStatusChange,
  onPriorityChange,
  onDepartmentChange,
  onAssigneeChange,
  onDeadlineChange,
  onDeleteTask,
  onReorderTasks,
}: PhaseTaskTableProps) {
  const [tasks, setTasks] = useState<TaskRow[]>(initialTasks);
  const [draggedTaskId, setDraggedTaskId] = useState<string | null>(null);
  const [dragOverTaskId, setDragOverTaskId] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    setTasks(initialTasks);
  }, [initialTasks]);

  const handleDragStart = (e: React.DragEvent<HTMLTableRowElement>, taskId: string) => {
    if (!canManage) return;
    setDraggedTaskId(taskId);
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("text/plain", taskId);
  };

  const handleDragOver = (e: React.DragEvent<HTMLTableRowElement>, taskId: string) => {
    if (!canManage || !draggedTaskId || draggedTaskId === taskId) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    if (dragOverTaskId !== taskId) {
      setDragOverTaskId(taskId);
    }
  };

  const handleDragLeave = (_e: React.DragEvent<HTMLTableRowElement>, taskId: string) => {
    if (dragOverTaskId === taskId) {
      setDragOverTaskId(null);
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLTableRowElement>, targetTaskId: string) => {
    e.preventDefault();
    if (!canManage || !draggedTaskId || draggedTaskId === targetTaskId) {
      setDraggedTaskId(null);
      setDragOverTaskId(null);
      return;
    }

    const currentList = [...tasks];
    const fromIndex = currentList.findIndex((t) => t.id === draggedTaskId);
    const toIndex = currentList.findIndex((t) => t.id === targetTaskId);

    if (fromIndex === -1 || toIndex === -1) {
      setDraggedTaskId(null);
      setDragOverTaskId(null);
      return;
    }

    // Reorder array
    const [moved] = currentList.splice(fromIndex, 1);
    currentList.splice(toIndex, 0, moved);

    setTasks(currentList);
    setDraggedTaskId(null);
    setDragOverTaskId(null);

    const orderedIds = currentList.map((t) => t.id);
    if (onReorderTasks) {
      startTransition(() => {
        void onReorderTasks(phaseId, orderedIds);
      });
    }
  };

  const handleDragEnd = () => {
    setDraggedTaskId(null);
    setDragOverTaskId(null);
  };

  if (tasks.length === 0) {
    return <p className="text-sm text-gray-2 py-2">Chưa có đầu việc nào trong giai đoạn này.</p>;
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm border-collapse">
        <thead>
          <tr className="border-b border-gray-3 text-xs font-semibold text-gray-2">
            {canManage && <th className="w-8 py-2.5 pl-2 pr-1 text-center" title="Kéo thả để sắp xếp vị trí">#</th>}
            <th className="min-w-[200px] py-2.5 pl-2 pr-3">Đầu việc</th>
            <th className="min-w-[140px] py-2.5 px-3 whitespace-nowrap">Đơn vị chủ trì</th>
            <th className="w-[145px] py-2.5 px-2 whitespace-nowrap">Người phụ trách</th>
            <th className="w-[130px] py-2.5 px-2 whitespace-nowrap">Hạn</th>
            <th className="w-[115px] py-2.5 px-2 whitespace-nowrap">Ưu tiên</th>
            <th className="w-[135px] py-2.5 px-2 whitespace-nowrap">Trạng thái</th>
            {canManage && <th className="w-10 py-2.5 pr-3" />}
          </tr>
        </thead>
        <tbody className={cn(isPending && "opacity-80 transition-opacity")}>
          {tasks.map((task, idx) => {
            const isAssignee = task.assigneeId === currentUserId;
            const canEditStatus = canUpdateTaskStatus(role, isProjectPm, isAssignee);
            const isDragging = draggedTaskId === task.id;
            const isDragOver = dragOverTaskId === task.id;

            return (
              <tr
                key={task.id}
                draggable={canManage}
                onDragStart={(e) => handleDragStart(e, task.id)}
                onDragOver={(e) => handleDragOver(e, task.id)}
                onDragLeave={(e) => handleDragLeave(e, task.id)}
                onDrop={(e) => handleDrop(e, task.id)}
                onDragEnd={handleDragEnd}
                className={cn(
                  "border-b border-l-4 border-gray-3/60 last:border-b-0 transition-colors group",
                  TASK_ROW_ACCENT[task.effectiveStatus],
                  isDragging && "opacity-40 bg-gray-100",
                  isDragOver && "border-t-2 border-t-viettel-red bg-red-50/40",
                )}
              >
                {/* Drag Handle & Order */}
                {canManage && (
                  <td className="py-2.5 pl-2 pr-1 text-center align-middle">
                    <div
                      className="flex items-center justify-center cursor-grab active:cursor-grabbing text-gray-300 group-hover:text-gray-500 hover:text-viettel-red transition-colors"
                      title="Kéo thả để sắp xếp vị trí đầu việc"
                    >
                      <GripVertical className="h-4 w-4" />
                    </div>
                  </td>
                )}

                {/* Title */}
                <td className="py-2.5 pl-2 pr-3 font-medium text-ink">
                  <ContactTooltip contacts={task.contacts}>
                    <Link
                      href={`/projects/${projectId}/tasks/${task.id}`}
                      className="hover:text-viettel-red hover:underline"
                    >
                      {task.title}
                    </Link>
                  </ContactTooltip>
                </td>

                {/* Department */}
                <td className="py-2.5 px-3 text-xs font-medium text-gray-1 whitespace-nowrap">
                  <TaskDepartmentSelect
                    department={task.department}
                    canEdit={canManage}
                    onChange={(d) => onDepartmentChange(task.id, d)}
                  />
                </td>

                {/* Assignee */}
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
                        onChange={(aid) => onAssigneeChange(task.id, aid)}
                      />
                    ) : (
                      <span className="text-xs font-medium text-ink hover:text-viettel-red transition-colors cursor-pointer">
                        {task.assigneeName ?? (
                          <span className="italic text-gray-2">Chưa gán</span>
                        )}
                      </span>
                    )}
                  </AssigneeHoverPreview>
                </td>

                {/* Deadline */}
                <td className="py-2.5 px-2 text-gray-1">
                  {canManage ? (
                    <TaskDeadlineSelect
                      deadline={task.deadline}
                      onChange={(dl) => onDeadlineChange(task.id, dl)}
                    />
                  ) : (
                    <span className="text-xs font-medium text-ink">
                      {task.deadline
                        ? new Date(task.deadline).toLocaleDateString("vi-VN")
                        : "—"}
                    </span>
                  )}
                </td>

                {/* Priority */}
                <td className="py-2.5 px-2">
                  {canManage ? (
                    <TaskPrioritySelect
                      priority={task.priority as TaskPriority}
                      onChange={(p) => onPriorityChange(task.id, p)}
                    />
                  ) : (
                    <TaskPriorityBadge priority={task.priority as TaskPriority} />
                  )}
                </td>

                {/* Status */}
                <td className="py-2.5 px-2">
                  {canEditStatus ? (
                    <TaskStatusSelect
                      status={task.effectiveStatus}
                      onChange={(st) => onStatusChange(task.id, st)}
                    />
                  ) : (
                    <TaskStatusBadge status={task.effectiveStatus} />
                  )}
                </td>

                {/* Delete Action */}
                {canManage && (
                  <td className="py-2.5 pr-3 text-right">
                    <button
                      type="button"
                      onClick={() => {
                        if (confirm(`Xoá đầu việc "${task.title}"?`)) {
                          void onDeleteTask(task.id);
                        }
                      }}
                      className="rounded p-1 text-gray-300 hover:bg-viettel-red/10 hover:text-viettel-red transition-colors"
                      title="Xoá đầu việc"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </td>
                )}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
