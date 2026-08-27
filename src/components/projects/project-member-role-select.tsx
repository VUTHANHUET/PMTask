"use client";

import { useState, useTransition } from "react";
import { Crown, ShieldCheck, User, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils/cn";
import { updateProjectMemberRoleAction } from "@/app/(dashboard)/projects/[projectId]/actions";

interface ProjectMemberRoleSelectProps {
  projectId: string;
  memberUserId: string;
  currentRole: "pm" | "sub_pm" | "member";
  isMainPm: boolean;
  canManageRoles: boolean; // Only Admin or Project's main PM
}

export function ProjectMemberRoleSelect({
  projectId,
  memberUserId,
  currentRole,
  isMainPm,
  canManageRoles,
}: ProjectMemberRoleSelectProps) {
  const [role, setRole] = useState<"pm" | "sub_pm" | "member">(currentRole);
  const [isPending, startTransition] = useTransition();

  // If this user is the Main PM of the project
  if (isMainPm || role === "pm") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-red-200 bg-red-50 px-2 py-0.5 text-[11px] font-bold text-viettel-red">
        <Crown className="h-3 w-3 text-viettel-red" />
        Trưởng DA (PM)
      </span>
    );
  }

  const handleChange = (newRole: "sub_pm" | "member") => {
    if (newRole === role || isPending) return;
    const oldRole = role;
    setRole(newRole);

    startTransition(async () => {
      const res = await updateProjectMemberRoleAction(projectId, memberUserId, newRole);
      if (res?.error) {
        alert("Không thể cập nhật quyền: " + res.error);
        setRole(oldRole);
      }
    });
  };

  if (!canManageRoles) {
    if (role === "sub_pm") {
      return (
        <span className="inline-flex items-center gap-1 rounded-full border border-purple-200 bg-purple-50 px-2 py-0.5 text-[11px] font-semibold text-purple-700">
          <ShieldCheck className="h-3 w-3" />
          Phó PM (Sub-PM)
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-gray-200 bg-gray-100 px-2 py-0.5 text-[11px] font-medium text-gray-600">
        <User className="h-3 w-3 text-gray-400" />
        Thành viên
      </span>
    );
  }

  const isSubPm = role === "sub_pm";

  return (
    <div className="relative inline-flex items-center">
      <select
        value={role}
        disabled={isPending}
        onChange={(e) => handleChange(e.target.value as "sub_pm" | "member")}
        className={cn(
          "appearance-none rounded-lg border px-2 py-0.5 pl-6 pr-6 text-[11px] font-semibold outline-none transition-all cursor-pointer disabled:cursor-not-allowed disabled:opacity-70",
          isSubPm
            ? "border-purple-300 bg-purple-50 text-purple-800 focus:border-purple-500"
            : "border-gray-200 bg-gray-100 text-gray-700 focus:border-viettel-red",
        )}
        title="Click để phân quyền Sub-PM hoặc Thành viên trong dự án này"
      >
        <option value="member">Thành viên</option>
        <option value="sub_pm">Phó PM (Sub-PM)</option>
      </select>

      {isSubPm ? (
        <ShieldCheck className="pointer-events-none absolute left-1.5 h-3 w-3 text-purple-600" />
      ) : (
        <User className="pointer-events-none absolute left-1.5 h-3 w-3 text-gray-400" />
      )}

      <div className="pointer-events-none absolute right-1.5 flex items-center">
        {isPending ? (
          <Loader2 className="h-3 w-3 animate-spin text-gray-500" />
        ) : (
          <span className="text-[9px] text-gray-400">▼</span>
        )}
      </div>
    </div>
  );
}
