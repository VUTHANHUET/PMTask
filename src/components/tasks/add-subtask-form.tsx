"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui";

interface ActionState {
  error: string | null;
}

const initialState: ActionState = { error: null };

interface AddSubtaskFormProps {
  resetKey: number;
  action: (prevState: ActionState, formData: FormData) => Promise<ActionState>;
}

export function AddSubtaskForm({ resetKey, action }: AddSubtaskFormProps) {
  const [state, formAction, pending] = useActionState(action, initialState);

  return (
    <form
      key={resetKey}
      action={formAction}
      className="flex flex-wrap items-end gap-2 border-t border-gray-3/60 pt-3"
    >
      <label className="flex flex-1 flex-col gap-1 text-xs text-gray-1">
        Task con mới
        <input
          name="title"
          required
          placeholder="Vd: Kiểm tra log firewall ngày 1"
          className="rounded-md border border-gray-3 px-2 py-1.5 text-sm outline-none focus:border-viettel-red"
        />
      </label>
      <label className="flex flex-col gap-1 text-xs text-gray-1">
        Bắt đầu <span className="text-viettel-red">*</span>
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
        {pending ? "Đang thêm..." : "+ Thêm task con"}
      </Button>
      {state.error && <p className="w-full text-xs text-viettel-red-dark">{state.error}</p>}
    </form>
  );
}
