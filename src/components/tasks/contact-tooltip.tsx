import type { ReactNode } from "react";
import type { TaskContact } from "@/lib/data/tasks";

interface ContactTooltipProps {
  contacts: TaskContact[];
  children: ReactNode;
}

/** Hover vào children hiện tooltip đầu mối phối hợp — nếu chưa có dữ liệu thì trả nguyên children. */
export function ContactTooltip({ contacts, children }: ContactTooltipProps) {
  if (contacts.length === 0) {
    return <>{children}</>;
  }

  return (
    <span className="group relative inline-block cursor-help border-b border-dotted border-gray-2">
      {children}
      <span className="pointer-events-none invisible absolute left-0 top-full z-20 mt-1 w-max max-w-xs rounded-md border border-gray-3 bg-white px-3 py-2 text-xs shadow-lg group-hover:visible">
        <span className="block font-semibold text-viettel-red">
          Đầu mối phối hợp ({contacts.length})
        </span>
        {contacts.map((c, i) => (
          <span key={c.id} className="mt-1.5 block border-t border-gray-3/40 pt-1.5 first:mt-1 first:border-0 first:pt-0">
            {c.contactName && <span className="block font-medium text-ink">{c.contactName}</span>}
            {c.organization && <span className="block text-gray-1">{c.organization}</span>}
            {c.contactInfo && <span className="block text-gray-2">{c.contactInfo}</span>}
          </span>
        ))}
      </span>
    </span>
  );
}
