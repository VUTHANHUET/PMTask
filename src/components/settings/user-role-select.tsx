"use client";

import { useState, useTransition } from "react";
import { Shield, ShieldAlert, User, Check, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils/cn";
import { updateUserRoleAction } from "@/app/(dashboard)/settings/actions";
import type { Role } from "@/lib/constants/roles";
import { ROLE_LABELS } from "@/lib/constants/roles";

interface UserRoleSelectProps {
  userId: string;
  currentRole: Role;
  isAdminCaller: boolean;
  isSelf: boolean;
}

const ROLE_STYLES: Record<Role, { bg: string; text: string; icon: any }> = {
  admin: {
    bg: "bg-red-50 text-viettel-red-dark border-red-200",
    text: "Quản trị viên",
    icon: ShieldAlert,
  },
  pm: {
    bg: "bg-indigo-50 text-indigo-700 border-indigo-200",
    text: "Quản lý DA (PM)",
    icon: Shield,
  },
  member: {
    bg: "bg-gray-100 text-gray-700 border-gray-200",
    text: "Thành viên",
    icon: User,
  },
};

export function UserRoleSelect({
  userId,
  currentRole,
  isAdminCaller,
  isSelf,
}: UserRoleSelectProps) {
  const [role, setRole] = useState<Role>(currentRole);
  const [isPending, startTransition] = useTransition();

  const handleChange = (newRole: Role) => {
    if (newRole === role || isPending) return;
    const oldRole = role;
    setRole(newRole);

    startTransition(async () => {
      const res = await updateUserRoleAction(userId, newRole);
      if (res?.error) {
        alert("Không thể đổi quyền: " + res.error);
        setRole(oldRole);
      }
    });
  };

  const style = ROLE_STYLES[role] || ROLE_STYLES.member;
  const Icon = style.icon;

  if (!isAdminCaller || isSelf) {
    return (
      <span
        className={cn(
          "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold",
          style.bg,
        )}
        title={isSelf ? "Bạn không thể thay đổi quyền của chính mình" : undefined}
      >
        <Icon className="h-3.5 w-3.5" />
        {style.text}
      </span>
    );
  }

  return (
    <div className="relative inline-flex items-center">
      <select
        value={role}
        disabled={isPending}
        onChange={(e) => handleChange(e.target.value as Role)}
        className={cn(
          "appearance-none rounded-lg border px-2.5 py-1 pl-7 pr-7 text-xs font-semibold outline-none transition-all cursor-pointer disabled:cursor-not-allowed disabled:opacity-70",
          style.bg,
        )}
        title="Click để thay đổi vai trò"
      >
        <option value="member">Thành viên (Member)</option>
        <option value="pm">Quản lý dự án (PM)</option>
        <option value="admin">Quản trị hệ thống (Admin)</option>
      </select>

      <Icon className="pointer-events-none absolute left-2 h-3.5 w-3.5 opacity-80" />

      <div className="pointer-events-none absolute right-2 flex items-center">
        {isPending ? (
          <Loader2 className="h-3.5 w-3.5 animate-spin text-gray-500" />
        ) : (
          <span className="text-[10px] text-gray-400">▼</span>
        )}
      </div>
    </div>
  );
}
