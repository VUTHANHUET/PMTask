"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui";

interface ActionState {
  error: string | null;
}

const initialState: ActionState = { error: null };

interface TaskScheduleFormProps {
  plannedStart: string | null;
  deadline: string | null;
  action: (prevState: ActionState, formData: FormData) => Promise<ActionState>;
}

function toDateInputValue(value: string | null) {
  if (!value) return "";
  return value.slice(0, 10);
}

export function TaskScheduleForm({ plannedStart, deadline, action }: TaskScheduleFormProps) {
  const [state, formAction, pending] = useActionState(action, initialState);

  return (
    <form action={formAction} className="flex flex-col gap-3 sm:flex-row sm:items-end">
      <label className="flex flex-1 flex-col gap-1 text-xs text-gray-1">
        Bắt đầu dự kiến
        <input
          type="date"
          name="plannedStart"
          defaultValue={toDateInputValue(plannedStart)}
          className="rounded-md border border-gray-3 px-3 py-1.5 text-sm outline-none focus:border-viettel-red"
        />
      </label>
      <label className="flex flex-1 flex-col gap-1 text-xs text-gray-1">
        Hạn (kết thúc dự kiến)
        <input
          type="date"
          name="deadline"
          defaultValue={toDateInputValue(deadline)}
          className="rounded-md border border-gray-3 px-3 py-1.5 text-sm outline-none focus:border-viettel-red"
        />
      </label>
      <Button type="submit" variant="secondary" disabled={pending}>
        {pending ? "Đang lưu..." : "Lưu"}
      </Button>
      {state.error && <p className="text-xs text-viettel-red-dark">{state.error}</p>}
    </form>
  );
}
