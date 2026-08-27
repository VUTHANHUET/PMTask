import { TASK_STATUSES, type TaskStatus } from "@/lib/constants/task-status";

export type WorkloadCounts = Record<TaskStatus, number>;

export interface MemberWorkload {
  id: string;
  fullName: string | null;
  department: string | null;
  avatarUrl?: string | null;
  role?: string | null;
  projectRole?: "pm" | "sub_pm" | "member";
  total: number;
  counts: WorkloadCounts;
}

function emptyCounts(): WorkloadCounts {
  const counts = {} as WorkloadCounts;
  for (const status of TASK_STATUSES) counts[status] = 0;
  return counts;
}

/** Gộp task theo assignee để hiển thị badge số lượng theo trạng thái — tính thuần ở JS từ dữ liệu đã fetch, không cần query thêm. */
export function computeMemberWorkloads(
  teammates: {
    id: string;
    fullName: string | null;
    department: string | null;
    avatarUrl?: string | null;
    role?: string | null;
    projectRole?: "pm" | "sub_pm" | "member";
  }[],
  tasks: { assigneeId: string | null; effectiveStatus: TaskStatus }[],
): MemberWorkload[] {
  const byAssignee = new Map<string, WorkloadCounts>();

  for (const task of tasks) {
    if (!task.assigneeId) continue;
    const counts = byAssignee.get(task.assigneeId) ?? emptyCounts();
    counts[task.effectiveStatus] += 1;
    byAssignee.set(task.assigneeId, counts);
  }

  return teammates.map((t) => {
    const counts = byAssignee.get(t.id) ?? emptyCounts();
    const total = Object.values(counts).reduce((sum, n) => sum + n, 0);
    return {
      id: t.id,
      fullName: t.fullName,
      department: t.department,
      avatarUrl: t.avatarUrl,
      role: t.role,
      projectRole: t.projectRole,
      total,
      counts,
    };
  });
}
