import { Users2 } from "lucide-react";
import { TASK_STATUS_LABELS, TASK_STATUSES } from "@/lib/constants/task-status";
import { TASK_STATUS_BADGE_CLASS } from "@/components/tasks/task-status-badge";
import { UserAvatar } from "@/components/ui/user-avatar";
import { ProjectMemberRoleSelect } from "./project-member-role-select";
import { cn } from "@/lib/utils/cn";
import type { MemberWorkload } from "@/lib/utils/workload";

interface MemberWorkloadListProps {
  members: MemberWorkload[];
  projectId?: string;
  projectPmId?: string;
  canManageRoles?: boolean;
}

export function MemberWorkloadList({
  members,
  projectId,
  projectPmId,
  canManageRoles = false,
}: MemberWorkloadListProps) {
  if (members.length === 0) {
    return <p className="text-sm text-gray-2">Chưa có thành viên nào trong dự án.</p>;
  }

  return (
    <div className="flex flex-col gap-1">
      <div className="mb-1 flex items-center justify-between text-xs font-medium text-gray-2">
        <div className="flex items-center gap-1.5">
          <Users2 className="h-3.5 w-3.5" />
          Thành viên & Phân quyền điều hành dự án
        </div>
        {canManageRoles && (
          <span className="text-[11px] text-purple-700 font-medium">
            💡 Trưởng DA (PM) có thể chỉ định Phó PM (Sub-PM) để hỗ trợ điều hành & gán việc
          </span>
        )}
      </div>
      <ul className="flex flex-col gap-2">
        {members.map((member) => (
          <li
            key={member.id}
            className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-gray-3/50 bg-surface/60 p-2.5 text-sm transition-colors hover:bg-surface"
          >
            <div className="flex items-center gap-2.5">
              <UserAvatar
                name={member.fullName}
                avatarUrl={member.avatarUrl}
                size="sm"
                className="shadow-2xs ring-1 ring-gray-3"
              />
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-medium text-ink">
                  {member.fullName ?? "(chưa đặt tên)"}
                </span>
                {member.department && (
                  <span className="text-xs text-gray-2">({member.department})</span>
                )}
                {projectId && (
                  <ProjectMemberRoleSelect
                    projectId={projectId}
                    memberUserId={member.id}
                    currentRole={member.projectRole || (member.id === projectPmId ? "pm" : "member")}
                    isMainPm={member.id === projectPmId}
                    canManageRoles={canManageRoles}
                  />
                )}
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-xs font-semibold text-gray-2">{member.total} task</span>
              {TASK_STATUSES.filter((status) => member.counts[status] > 0).map((status) => (
                <span
                  key={status}
                  className={cn(
                    "rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap",
                    TASK_STATUS_BADGE_CLASS[status],
                  )}
                >
                  {member.counts[status]} {TASK_STATUS_LABELS[status]}
                </span>
              ))}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
