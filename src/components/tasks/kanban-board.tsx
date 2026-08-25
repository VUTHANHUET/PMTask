"use client";

import { useState, useSyncExternalStore } from "react";
import Link from "next/link";
import {
  DndContext,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
  PointerSensor,
  type DragEndEvent,
} from "@dnd-kit/core";
import { cn } from "@/lib/utils/cn";
import { getPhaseIcon } from "@/lib/utils/phase-icon";
import { TASK_STATUS_LABELS, type TaskStatus } from "@/lib/constants/task-status";
import { Card, SectionHeader } from "@/components/ui";
import { TaskStatusBadge, TASK_ROW_ACCENT } from "./task-status-badge";
import { ContactTooltip } from "./contact-tooltip";
import type { TaskContact } from "@/lib/data/tasks";

export interface KanbanTask {
  id: string;
  title: string;
  phaseId: string;
  department: string | null;
  assigneeName: string | null;
  deadline: string | null;
  status: TaskStatus;
  effectiveStatus: TaskStatus;
  contacts: TaskContact[];
  canEdit: boolean;
}

export interface KanbanPhase {
  id: string;
  name: string;
  orderIndex: number;
}

/**
 * true chỉ sau khi hydrate xong ở client, false khi render server — cách React khuyến nghị hiện
 * nay để chặn render 1 subtree cho tới khi chắc chắn ở client (không dùng setState trong effect,
 * bị react-hooks/set-state-in-effect chặn). Dùng để tránh hydration mismatch của dnd-kit: thư
 * viện đếm id nội bộ (aria-describedby) theo lượt DndContext render, và React Strict Mode ở dev
 * render 2 lần khiến số đếm lệch giữa server/client — không phải lỗi thật, chỉ là cảnh báo dev.
 */
function useIsClient() {
  return useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
}

// Kanban chỉ có 4 cột theo trạng thái THẬT có thể chọn — "Trễ hạn" là cờ tính động (effectiveStatus),
// không phải trạng thái để kéo vào, nên không có cột riêng (xem docs/architecture.md).
const COLUMNS: { status: TaskStatus; label: string }[] = [
  { status: "not_started", label: TASK_STATUS_LABELS.not_started },
  { status: "in_progress", label: TASK_STATUS_LABELS.in_progress },
  { status: "pending_approval", label: TASK_STATUS_LABELS.pending_approval },
  { status: "completed", label: TASK_STATUS_LABELS.completed },
];

// id cột = "<phaseId>:<status>" để không trùng giữa các giai đoạn trong cùng 1 DndContext.
function columnId(phaseId: string, status: TaskStatus) {
  return `${phaseId}:${status}`;
}

function statusFromColumnId(id: string): TaskStatus {
  return id.slice(id.lastIndexOf(":") + 1) as TaskStatus;
}

interface KanbanBoardProps {
  phases: KanbanPhase[];
  tasks: KanbanTask[];
  projectId: string;
  onStatusChange: (taskId: string, projectId: string, status: TaskStatus) => Promise<void>;
}

/** Mỗi giai đoạn có 1 board 4 cột riêng — kéo-thả đổi trạng thái, dùng chung 1 DndContext cho cả trang. */
export function KanbanBoard({
  phases = [],
  tasks = [],
  projectId,
  onStatusChange,
}: KanbanBoardProps) {
  const [items, setItems] = useState(tasks);
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
  );

  const isClient = useIsClient();

  if (!isClient) {
    return <p className="text-sm text-gray-2">Đang tải bảng Kanban...</p>;
  }

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!over) return;

    const taskId = String(active.id);
    const newStatus = statusFromColumnId(String(over.id));
    const task = items.find((t) => t.id === taskId);
    if (!task || !task.canEdit || task.status === newStatus) return;

    setItems((prev) =>
      prev.map((t) =>
        t.id === taskId ? { ...t, status: newStatus, effectiveStatus: newStatus } : t,
      ),
    );
    void onStatusChange(taskId, projectId, newStatus);
  }

  return (
    <DndContext sensors={sensors} onDragEnd={handleDragEnd}>
      <div className="flex flex-col gap-8">
        {phases.map((phase) => {
          const phaseTasks = items.filter((t) => t.phaseId === phase.id);

          return (
            <Card key={phase.id}>
              <SectionHeader
                icon={getPhaseIcon(phase.orderIndex)}
                title={phase.name}
                right={<span className="text-xs text-gray-2">{phaseTasks.length} task</span>}
              />
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {COLUMNS.map((col) => (
                  <KanbanColumn
                    key={columnId(phase.id, col.status)}
                    id={columnId(phase.id, col.status)}
                    label={col.label}
                    tasks={phaseTasks.filter((t) => t.status === col.status)}
                    projectId={projectId}
                  />
                ))}
              </div>
            </Card>
          );
        })}
      </div>
    </DndContext>
  );
}

function KanbanColumn({
  id,
  label,
  tasks,
  projectId,
}: {
  id: string;
  label: string;
  tasks: KanbanTask[];
  projectId: string;
}) {
  const { setNodeRef, isOver } = useDroppable({ id });

  return (
    <div
      ref={setNodeRef}
      className={cn(
        "flex min-h-[100px] flex-col gap-2 rounded-lg border border-gray-3 bg-surface p-3 transition-colors",
        isOver && "border-viettel-red bg-viettel-red/5",
      )}
    >
      <div className="mb-1 flex items-center justify-between">
        <span className="text-xs font-semibold text-gray-1">{label}</span>
        <span className="rounded-full bg-white px-2 py-0.5 text-xs text-gray-2">
          {tasks.length}
        </span>
      </div>
      {tasks.map((task) => (
        <KanbanCard key={task.id} task={task} projectId={projectId} />
      ))}
    </div>
  );
}

function KanbanCard({ task, projectId }: { task: KanbanTask; projectId: string }) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: task.id,
    disabled: !task.canEdit,
  });

  const style = transform
    ? { transform: `translate3d(${transform.x}px, ${transform.y}px, 0)` }
    : undefined;

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...(task.canEdit ? { ...listeners, ...attributes } : {})}
      className={cn(
        "min-w-0 rounded-md border-l-4 bg-white p-3 text-sm shadow-sm",
        TASK_ROW_ACCENT[task.effectiveStatus],
        task.canEdit ? "cursor-grab touch-none active:cursor-grabbing" : "cursor-default",
        isDragging && "z-10 opacity-60 shadow-lg",
      )}
    >
      <ContactTooltip contacts={task.contacts}>
        <Link
          href={`/projects/${projectId}/tasks/${task.id}`}
          className="block break-words font-medium text-ink hover:text-viettel-red hover:underline"
        >
          {task.title}
        </Link>
      </ContactTooltip>
      {task.department && (
        <p className="mt-1 truncate text-xs text-gray-2">{task.department}</p>
      )}
      <div className="mt-2 flex items-center justify-between gap-2 text-xs text-gray-2">
        <span className="min-w-0 truncate">{task.assigneeName ?? "Chưa gán"}</span>
        {task.deadline && (
          <span className="shrink-0">{new Date(task.deadline).toLocaleDateString("vi-VN")}</span>
        )}
      </div>
      {task.effectiveStatus === "overdue" && (
        <div className="mt-2">
          <TaskStatusBadge status="overdue" />
        </div>
      )}
    </div>
  );
}
