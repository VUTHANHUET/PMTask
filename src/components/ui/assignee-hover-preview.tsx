"use client";

import { useState, useRef, type ReactNode } from "react";
import { UserAvatar } from "./user-avatar";
import { ROLE_LABELS, type Role } from "@/lib/constants/roles";
import { cn } from "@/lib/utils/cn";

export interface AssigneeHoverPreviewProps {
  name: string | null;
  avatarUrl?: string | null;
  department?: string | null;
  role?: string | null;
  children: ReactNode;
  className?: string;
}

export function AssigneeHoverPreview({
  name,
  avatarUrl,
  department,
  role,
  children,
  className,
}: AssigneeHoverPreviewProps) {
  const [isOpen, setIsOpen] = useState(false);
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);

  if (!name || name === "Chưa gán") {
    return <>{children}</>;
  }

  const handleMouseEnter = () => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    timeoutRef.current = setTimeout(() => setIsOpen(true), 150);
  };

  const handleMouseLeave = () => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    timeoutRef.current = setTimeout(() => setIsOpen(false), 150);
  };

  const roleLabel = role && ROLE_LABELS[role as Role] ? ROLE_LABELS[role as Role] : null;

  return (
    <div
      className={cn("relative inline-flex items-center", className)}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      {children}

      {isOpen && (
        <div className="absolute top-full left-0 z-50 mt-2 min-w-[220px] rounded-xl border border-gray-3 bg-white p-3 shadow-2xl animate-in fade-in zoom-in-95 duration-150 pointer-events-none">
          <div className="flex items-center gap-3">
            <UserAvatar
              name={name}
              avatarUrl={avatarUrl}
              size="lg"
              className="ring-2 ring-viettel-red/20 shadow-xs shrink-0"
            />
            <div className="min-w-0 flex-1 text-left">
              <p className="text-xs font-bold text-ink truncate">{name}</p>
              {department && (
                <p className="text-[11px] text-gray-2 truncate">{department}</p>
              )}
              {roleLabel && (
                <span className="mt-1 inline-block rounded bg-viettel-red/10 px-2 py-0.5 text-[10px] font-bold text-viettel-red">
                  {roleLabel}
                </span>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
