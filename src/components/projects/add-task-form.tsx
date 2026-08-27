"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui";
import { DEPARTMENTS } from "@/lib/constants/departments";
import type { Teammate } from "@/lib/data/projects";
import type { ActionState } from "@/app/(dashboard)/projects/[projectId]/actions";

const initialState: ActionState = { error: null };

interface AddTaskFormProps {
  teammates: Teammate[];
  action: (prevState: ActionState, formData: FormData) => Promise<ActionState>;
}

export function AddTaskForm({ teammates, action }: AddTaskFormProps) {
  const [state, formAction, pending] = useActionState(action, initialState);

  return (
    <form
      action={formAction}
      className="mt-3 flex flex-wrap items-end gap-2 border-t border-gray-3/60 pt-3"
    >
      <label className="flex flex-col gap-1 text-xs text-gray-1">
        Task mới
        <input
          name="title"
          required
          placeholder="Tên task"
          className="w-48 rounded-md border border-gray-3 px-2 py-1.5 text-sm outline-none focus:border-viettel-red"
        />
      </label>
      <label className="flex flex-col gap-1 text-xs text-gray-1">
        Đơn vị chủ trì
        <select
          name="department"
          className="rounded-md border border-gray-3 px-2 py-1.5 text-sm outline-none focus:border-viettel-red"
        >
          <option value="">—</option>
          {DEPARTMENTS.map((d) => (
            <option key={d} value={d}>
              {d}
            </option>
          ))}
        </select>
      </label>
      <label className="flex flex-col gap-1 text-xs text-gray-1">
        Người phụ trách
        <select
          name="assigneeId"
          className="rounded-md border border-gray-3 px-2 py-1.5 text-sm outline-none focus:border-viettel-red"
        >
          <option value="">Chưa gán</option>
          {teammates.map((t) => (
            <option key={t.id} value={t.id}>
              {t.fullName ?? "(chưa đặt tên)"}
            </option>
          ))}
        </select>
      </label>
      <label className="flex flex-col gap-1 text-xs text-gray-1">
        Bắt đầu dự kiến <span className="text-viettel-red">*</span>
        <input
          type="date"
          name="plannedStart"
          required
          className="rounded-md border border-gray-3 px-2 py-1.5 text-sm outline-none focus:border-viettel-red"
        />
      </label>
      <label className="flex flex-col gap-1 text-xs text-gray-1">
        Hạn <span className="text-viettel-red">*</span>
        <input
          type="date"
          name="deadline"
          required
          className="rounded-md border border-gray-3 px-2 py-1.5 text-sm outline-none focus:border-viettel-red"
        />
      </label>
      <Button type="submit" variant="secondary" disabled={pending}>
        {pending ? "Đang thêm..." : "+ Thêm task"}
      </Button>
      {state.error && <p className="w-full text-xs text-viettel-red-dark">{state.error}</p>}
    </form>
  );
}
