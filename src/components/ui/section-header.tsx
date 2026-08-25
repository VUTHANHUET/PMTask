import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

interface SectionHeaderProps {
  icon: LucideIcon;
  title: string;
  subtitle?: string;
  right?: ReactNode;
}

/** Header có icon tròn nền đỏ Viettel cho mọi "mục lớn" (card, section) — xem docs/design-system.md. */
export function SectionHeader({ icon: Icon, title, subtitle, right }: SectionHeaderProps) {
  return (
    <div className="mb-4 flex items-center justify-between gap-3 border-b border-gray-3/60 pb-3">
      <div className="flex items-center gap-3">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-viettel-red text-white">
          <Icon className="h-4 w-4" />
        </span>
        <div>
          <h2 className="font-semibold text-ink">{title}</h2>
          {subtitle && <p className="text-xs text-gray-2">{subtitle}</p>}
        </div>
      </div>
      {right}
    </div>
  );
}
