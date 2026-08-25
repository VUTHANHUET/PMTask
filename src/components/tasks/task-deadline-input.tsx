"use client";

import { useState, useTransition } from "react";

interface TaskDeadlineInputProps {
  taskId: string;
  plannedStart: string | null;
  deadline: string | null;
  onChange: (plannedStart: string | null, deadline: string | null) => Promise<void> | void;
}

function toDateValue(value: string | null): string {
  if (!value) return "";
  return value.slice(0, 10);
}

/**
 * Inline date inputs cho planned_start và deadline — dùng trên bảng task.
 * Gọi server action mỗi khi giá trị thay đổi (onChange trên input[type=date]).
 */
export function TaskDeadlineInput({
  plannedStart,
  deadline,
  onChange,
}: TaskDeadlineInputProps) {
  const [start, setStart] = useState(toDateValue(plannedStart));
  const [end, setEnd] = useState(toDateValue(deadline));
  const [isPending, startTransition] = useTransition();

  function handleChange(newStart: string, newEnd: string) {
    startTransition(() => {
      void onChange(newStart || null, newEnd || null);
    });
  }

  return (
    <div className="flex items-center gap-1">
      <input
        type="date"
        value={start}
        disabled={isPending}
        onChange={(e) => {
          setStart(e.target.value);
          handleChange(e.target.value, end);
        }}
        title="Bắt đầu dự kiến"
        className="w-[110px] rounded border border-gray-3 px-1 py-0.5 text-xs text-gray-1 outline-none focus:border-viettel-red disabled:opacity-60"
      />
      <span className="text-gray-2">→</span>
      <input
        type="date"
        value={end}
        disabled={isPending}
        onChange={(e) => {
          setEnd(e.target.value);
          handleChange(start, e.target.value);
        }}
        title="Hạn hoàn thành"
        className="w-[110px] rounded border border-gray-3 px-1 py-0.5 text-xs text-gray-1 outline-none focus:border-viettel-red disabled:opacity-60"
      />
    </div>
  );
}
