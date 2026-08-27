"use client";

import { useState, useTransition } from "react";
import { DEPARTMENTS } from "@/lib/constants/departments";
import { cn } from "@/lib/utils/cn";

interface TaskDepartmentSelectProps {
  department: string | null;
  canEdit?: boolean;
  onChange?: (department: string | null) => Promise<void> | void;
}

export function TaskDepartmentSelect({
  department,
  canEdit = true,
  onChange,
}: TaskDepartmentSelectProps) {
  const [current, setCurrent] = useState<string | null>(department);
  const [isPending, startTransition] = useTransition();

  // Đảm bảo nếu department hiện tại là giá trị tuỳ biến thì vẫn xuất hiện trong options
  const departmentOptions = Array.from(
    new Set([
      ...DEPARTMENTS,
      ...(current && !DEPARTMENTS.includes(current as any) ? [current] : []),
    ]),
  );

  if (!canEdit || !onChange) {
    return (
      <span
        className={cn(
          "inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium",
          current
            ? "bg-slate-100 text-ink border border-gray-3/60"
            : "text-gray-2 italic",
        )}
      >
        {current || "—"}
      </span>
    );
  }

  return (
    <select
      value={current || ""}
      disabled={isPending}
      onChange={(event) => {
        const val = event.target.value;
        const next = val ? val : null;
        setCurrent(next);
        startTransition(() => {
          void onChange(next);
        });
      }}
      className={cn(
        "select-inline max-w-[150px] rounded-lg border border-gray-3/80 bg-white px-2 py-1 text-xs font-semibold text-ink transition-colors hover:border-viettel-red focus:border-viettel-red outline-none disabled:opacity-60",
        current ? "bg-slate-50/80 text-ink" : "text-gray-2 italic",
      )}
      title="Chọn Đơn vị chủ trì"
    >
      <option value="">— Chưa gán —</option>
      {departmentOptions.map((dept) => (
        <option key={dept} value={dept}>
          {dept}
        </option>
      ))}
    </select>
  );
}
