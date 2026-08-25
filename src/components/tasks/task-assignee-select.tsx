"use client";

import { useTransition } from "react";
import type { Teammate } from "@/lib/data/projects";

interface TaskAssigneeSelectProps {
  assigneeId: string | null;
  teammates: Teammate[];
  onChange: (assigneeId: string | null) => Promise<void> | void;
}

export function TaskAssigneeSelect({
  assigneeId,
  teammates,
  onChange,
}: TaskAssigneeSelectProps) {
  const [isPending, startTransition] = useTransition();

  return (
    <select
      defaultValue={assigneeId ?? ""}
      disabled={isPending}
      onChange={(event) => {
        const next = event.target.value || null;
        startTransition(() => {
          void onChange(next);
        });
      }}
      className="rounded-md border border-gray-3 bg-white px-2 py-1 text-xs text-ink disabled:opacity-60"
    >
      <option value="">Chưa gán</option>
      {teammates.map((t) => (
        <option key={t.id} value={t.id}>
          {t.fullName ?? "(chưa đặt tên)"}
        </option>
      ))}
    </select>
  );
}
