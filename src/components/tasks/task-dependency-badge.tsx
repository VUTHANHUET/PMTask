"use client";

import { useState, useTransition } from "react";
import { Link2, Plus, X, ChevronDown, ChevronUp } from "lucide-react";
import type { TaskStatus } from "@/lib/constants/task-status";
import { TASK_STATUS_LABELS } from "@/lib/constants/task-status";

export interface DependencyInfo {
  id: string;
  dependsOnTaskId: string;
  dependsOnTitle: string;
  dependsOnStatus: TaskStatus;
  projectName: string;
}

export interface LinkableTask {
  id: string;
  title: string;
  projectName: string;
}

interface TaskDependencyBadgeProps {
  dependencies: DependencyInfo[];
  /** Task cùng project mà user có thể liên kết thêm (loại trừ chính mình + đã liên kết). */
  linkableTasks: LinkableTask[];
  canManage: boolean;
  onAdd: (dependsOnTaskId: string) => Promise<void> | void;
  onRemove: (dependencyId: string) => Promise<void> | void;
}

export function TaskDependencyBadge({
  dependencies,
  linkableTasks,
  canManage,
  onAdd,
  onRemove,
}: TaskDependencyBadgeProps) {
  const [expanded, setExpanded] = useState(false);
  const [showAddForm, setShowAddForm] = useState(false);
  const [isPending, startTransition] = useTransition();

  if (dependencies.length === 0 && !canManage) return null;

  return (
    <div className="mt-1">
      <button
        onClick={() => setExpanded(!expanded)}
        className="inline-flex items-center gap-1 rounded-full border border-gray-3 bg-white px-2 py-0.5 text-xs text-gray-2 hover:border-sky-400 hover:text-sky-700"
      >
        <Link2 className="h-3 w-3" />
        {dependencies.length > 0
          ? `${dependencies.length} liên kết`
          : "Liên kết"}
        {expanded ? (
          <ChevronUp className="h-3 w-3" />
        ) : (
          <ChevronDown className="h-3 w-3" />
        )}
      </button>

      {expanded && (
        <div className="mt-2 space-y-1 rounded-lg border border-gray-3/60 bg-surface p-2">
          {dependencies.length === 0 && (
            <p className="text-xs text-gray-2 italic">Chưa có liên kết nào.</p>
          )}

          {dependencies.map((dep) => (
            <div
              key={dep.id}
              className="flex items-center justify-between gap-2 rounded-md bg-white px-2 py-1 text-xs"
            >
              <div className="flex items-center gap-1.5 truncate">
                <Link2 className="h-3 w-3 shrink-0 text-sky-500" />
                <span className="truncate text-ink">{dep.dependsOnTitle}</span>
                <span className="shrink-0 rounded-full bg-slate-100 px-1.5 py-0.5 text-[10px] text-slate-600">
                  {TASK_STATUS_LABELS[dep.dependsOnStatus] ?? dep.dependsOnStatus}
                </span>
              </div>
              {canManage && (
                <button
                  disabled={isPending}
                  onClick={() => {
                    startTransition(() => {
                      void onRemove(dep.id);
                    });
                  }}
                  className="shrink-0 text-gray-2 hover:text-viettel-red disabled:opacity-50"
                  title="Xoá liên kết"
                >
                  <X className="h-3 w-3" />
                </button>
              )}
            </div>
          ))}

          {canManage && !showAddForm && linkableTasks.length > 0 && (
            <button
              onClick={() => setShowAddForm(true)}
              className="flex items-center gap-1 text-xs text-sky-700 hover:text-sky-900"
            >
              <Plus className="h-3 w-3" />
              Thêm liên kết
            </button>
          )}

          {canManage && showAddForm && (
            <div className="flex items-center gap-1.5">
              <select
                id="dep-select"
                disabled={isPending}
                className="flex-1 rounded-md border border-gray-3 bg-white px-2 py-1 text-xs text-ink"
                defaultValue=""
              >
                <option value="" disabled>
                  Chọn task liên kết…
                </option>
                {linkableTasks.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.title} ({t.projectName})
                  </option>
                ))}
              </select>
              <button
                disabled={isPending}
                onClick={() => {
                  const select = document.getElementById("dep-select") as HTMLSelectElement;
                  if (!select?.value) return;
                  startTransition(() => {
                    void onAdd(select.value);
                  });
                  setShowAddForm(false);
                }}
                className="rounded-md bg-sky-600 px-2 py-1 text-xs text-white hover:bg-sky-700 disabled:opacity-50"
              >
                Thêm
              </button>
              <button
                onClick={() => setShowAddForm(false)}
                className="text-xs text-gray-2 hover:text-ink"
              >
                Huỷ
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
