import type { HTMLAttributes } from "react";
import { cn } from "@/lib/utils/cn";

/** Nền trắng, viền xám nhạt, bo góc — KHÔNG BAO GIỜ dùng nền tối (xem docs/design-system.md). */
export function Card({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "rounded-card border border-gray-3 bg-white p-6 shadow-sm",
        className,
      )}
      {...props}
    />
  );
}
