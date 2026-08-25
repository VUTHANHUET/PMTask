"use client";

import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { useCallback } from "react";
import { Filter, X } from "lucide-react";
import { TASK_STATUS_LABELS, type TaskStatus } from "@/lib/constants/task-status";
import { TASK_PRIORITY_LABELS, type TaskPriority } from "@/lib/constants/task-priority";

interface MyTasksFilterProps {
  /** Danh sách đầu mối phối hợp duy nhất (rút ra từ dữ liệu task) để hiện trong bộ lọc. */
  contacts: string[];
}

/**
 * Thanh lọc client-side cho trang "Việc của tôi".
 * Lưu state vào URL searchParams (status, priority, contact) — server component
 * đọc searchParams rồi lọc dữ liệu trước khi render.
 */
export function MyTasksFilter({ contacts }: MyTasksFilterProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const currentStatus = searchParams.get("status") ?? "";
  const currentPriority = searchParams.get("priority") ?? "";
  const currentContact = searchParams.get("contact") ?? "";

  const hasAnyFilter = currentStatus || currentPriority || currentContact;

  const updateParam = useCallback(
    (key: string, value: string) => {
      const params = new URLSearchParams(searchParams.toString());
      if (value) {
        params.set(key, value);
      } else {
        params.delete(key);
      }
      router.push(`${pathname}?${params.toString()}`, { scroll: false });
    },
    [router, pathname, searchParams],
  );

  const clearAll = useCallback(() => {
    router.push(pathname, { scroll: false });
  }, [router, pathname]);

  return (
    <div className="flex flex-wrap items-center gap-2 rounded-lg border border-gray-3/60 bg-surface px-3 py-2">
      <Filter className="h-4 w-4 text-gray-2" />
      <span className="text-xs font-medium text-gray-2">Lọc:</span>

      {/* Trạng thái */}
      <select
        value={currentStatus}
        onChange={(e) => updateParam("status", e.target.value)}
        className="rounded-md border border-gray-3 bg-white px-2 py-1 text-xs text-ink"
      >
        <option value="">Tất cả trạng thái</option>
        {Object.entries(TASK_STATUS_LABELS).map(([value, label]) => (
          <option key={value} value={value}>
            {label}
          </option>
        ))}
      </select>

      {/* Mức ưu tiên */}
      <select
        value={currentPriority}
        onChange={(e) => updateParam("priority", e.target.value)}
        className="rounded-md border border-gray-3 bg-white px-2 py-1 text-xs text-ink"
      >
        <option value="">Tất cả mức ưu tiên</option>
        {Object.entries(TASK_PRIORITY_LABELS).map(([value, label]) => (
          <option key={value} value={value}>
            {label}
          </option>
        ))}
      </select>

      {/* Đầu mối phối hợp */}
      {contacts.length > 0 && (
        <select
          value={currentContact}
          onChange={(e) => updateParam("contact", e.target.value)}
          className="rounded-md border border-gray-3 bg-white px-2 py-1 text-xs text-ink"
        >
          <option value="">Tất cả đầu mối</option>
          {contacts.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      )}

      {/* Nút xoá bộ lọc */}
      {hasAnyFilter && (
        <button
          onClick={clearAll}
          className="flex items-center gap-1 rounded-md px-2 py-1 text-xs text-viettel-red hover:bg-red-50"
        >
          <X className="h-3 w-3" />
          Xoá lọc
        </button>
      )}
    </div>
  );
}
