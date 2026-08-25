"use client";

import { useTransition } from "react";

interface TaskDeadlineSelectProps {
  deadline: string | null;
  onChange: (deadline: string | null) => Promise<void> | void;
}

/** Inline date input cho deadline — dùng trên bảng task trong trang chi tiết dự án. */
export function TaskDeadlineSelect({ deadline, onChange }: TaskDeadlineSelectProps) {
  const [isPending, startTransition] = useTransition();

  return (
    <input
      type="date"
      defaultValue={deadline ? deadline.slice(0, 10) : ""}
      disabled={isPending}
      onChange={(e) => {
        const v = e.target.value;
        startTransition(() => {
          void onChange(v || null);
        });
      }}
      className="w-[120px] rounded border border-gray-3 px-1 py-0.5 text-xs text-gray-1 outline-none focus:border-viettel-red disabled:opacity-60"
    />
  );
}
