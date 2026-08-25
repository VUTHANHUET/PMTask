import type { SupabaseClient } from "@supabase/supabase-js";
import type { TaskStatus } from "@/lib/constants/task-status";
import { computeEffectiveStatus } from "@/lib/utils/task-status";

export interface AssigneeWorkloadStat {
  id: string | null;
  name: string;
  avatarUrl: string | null;
  total: number;
  completed: number;
  overdue: number;
  isUnassigned: boolean;
}

export interface DashboardStats {
  /** Tổng quan */
  totalProjects: number;
  totalTasks: number;
  totalMembers: number;
  unassignedTasksCount: number;

  /** Phân bố task theo trạng thái (tính cả overdue động) */
  tasksByStatus: Record<TaskStatus, number>;

  /** Tiến độ từng dự án */
  projectProgress: {
    id: string;
    name: string;
    code: string | null;
    partnerName: string | null;
    total: number;
    completed: number;
    overdue: number;
    percent: number;
  }[];

  /** Task sắp trễ hạn (trong 3 ngày tới) */
  upcomingDeadlines: {
    id: string;
    title: string;
    projectName: string;
    deadline: string;
    status: TaskStatus;
    assigneeName: string | null;
  }[];

  /** Task đang quá hạn */
  overdueTasks: {
    id: string;
    title: string;
    projectId: string;
    projectName: string;
    deadline: string;
    assigneeName: string | null;
  }[];

  /** Phân bố task theo phòng ban */
  tasksByDepartment: { department: string; count: number }[];

  /** Phân bố task theo người phụ trách & Chưa gán */
  tasksByAssignee: AssigneeWorkloadStat[];
}

export async function getDashboardStats(
  supabase: SupabaseClient,
): Promise<DashboardStats> {
  // Fetch tất cả dữ liệu song song
  const [
    { data: projects },
    { data: tasks },
    { data: profiles },
  ] = await Promise.all([
    supabase
      .from("projects")
      .select("id, name, code, partner_name")
      .order("created_at", { ascending: false }),
    supabase
      .from("tasks_with_computed_status")
      .select("id, title, project_id, phase_id, status, effective_status, deadline, planned_start, department, assignee_id, parent_task_id"),
    supabase
      .from("profiles")
      .select("id, full_name, avatar_url"),
  ]);

  const projectList = projects ?? [];
  const taskList = (tasks ?? []).filter(t => !t.parent_task_id); // chỉ task chính, bỏ subtask
  const profileList = profiles ?? [];

  const nameById = new Map(profileList.map(p => [p.id, p.full_name ?? ""]));
  const projectNameById = new Map(projectList.map(p => [p.id, p.name]));
  const profileMap = new Map(profileList.map(p => [p.id, p]));

  // Tính effective status cho mỗi task
  const tasksWithEffective = taskList.map(t => ({
    ...t,
    effectiveStatus: computeEffectiveStatus(t.status, t.deadline) as TaskStatus,
  }));

  // 1. Task theo trạng thái
  const tasksByStatus: Record<TaskStatus, number> = {
    not_started: 0,
    in_progress: 0,
    pending_approval: 0,
    completed: 0,
    overdue: 0,
  };
  for (const t of tasksWithEffective) {
    tasksByStatus[t.effectiveStatus] = (tasksByStatus[t.effectiveStatus] ?? 0) + 1;
  }

  // 2. Tiến độ từng dự án
  const projectMap = new Map<string, { total: number; completed: number; overdue: number }>();
  for (const t of tasksWithEffective) {
    const entry = projectMap.get(t.project_id) ?? { total: 0, completed: 0, overdue: 0 };
    entry.total += 1;
    if (t.effectiveStatus === "completed") entry.completed += 1;
    if (t.effectiveStatus === "overdue") entry.overdue += 1;
    projectMap.set(t.project_id, entry);
  }

  const projectProgress = projectList.map(p => {
    const entry = projectMap.get(p.id) ?? { total: 0, completed: 0, overdue: 0 };
    return {
      id: p.id,
      name: p.name,
      code: p.code,
      partnerName: p.partner_name,
      total: entry.total,
      completed: entry.completed,
      overdue: entry.overdue,
      percent: entry.total === 0 ? 0 : Math.round((entry.completed / entry.total) * 100),
    };
  });

  // 3. Task sắp trễ (trong 3 ngày tới, chưa hoàn thành)
  const now = new Date();
  const threeDaysLater = new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000);
  const upcomingDeadlines = tasksWithEffective
    .filter(t => {
      if (!t.deadline || t.effectiveStatus === "completed" || t.effectiveStatus === "overdue") return false;
      const d = new Date(t.deadline);
      return d >= now && d <= threeDaysLater;
    })
    .sort((a, b) => new Date(a.deadline).getTime() - new Date(b.deadline).getTime())
    .slice(0, 10)
    .map(t => ({
      id: t.id,
      title: t.title,
      projectName: projectNameById.get(t.project_id) ?? "",
      deadline: t.deadline,
      status: t.effectiveStatus,
      assigneeName: t.assignee_id ? (nameById.get(t.assignee_id) ?? null) : null,
    }));

  // 4. Task quá hạn
  const overdueTasks = tasksWithEffective
    .filter(t => t.effectiveStatus === "overdue")
    .sort((a, b) => new Date(a.deadline).getTime() - new Date(b.deadline).getTime())
    .slice(0, 10)
    .map(t => ({
      id: t.id,
      title: t.title,
      projectId: t.project_id,
      projectName: projectNameById.get(t.project_id) ?? "",
      deadline: t.deadline,
      assigneeName: t.assignee_id ? (nameById.get(t.assignee_id) ?? null) : null,
    }));

  // 5. Task theo phòng ban
  const deptMap = new Map<string, number>();
  for (const t of tasksWithEffective) {
    const dept = t.department || "Chưa phân";
    deptMap.set(dept, (deptMap.get(dept) ?? 0) + 1);
  }
  const tasksByDepartment = [...deptMap.entries()]
    .map(([department, count]) => ({ department, count }))
    .sort((a, b) => b.count - a.count);

  // 6. Task theo người phụ trách (Assignee / Owner) & Chưa gán
  const assigneeMap = new Map<string | null, { total: number; completed: number; overdue: number }>();
  for (const t of tasksWithEffective) {
    const key = t.assignee_id ?? null;
    const entry = assigneeMap.get(key) ?? { total: 0, completed: 0, overdue: 0 };
    entry.total += 1;
    if (t.effectiveStatus === "completed") entry.completed += 1;
    if (t.effectiveStatus === "overdue") entry.overdue += 1;
    assigneeMap.set(key, entry);
  }

  const tasksByAssignee: AssigneeWorkloadStat[] = [...assigneeMap.entries()]
    .map(([assigneeId, counts]) => {
      if (!assigneeId) {
        return {
          id: null,
          name: "Chưa gán",
          avatarUrl: null,
          total: counts.total,
          completed: counts.completed,
          overdue: counts.overdue,
          isUnassigned: true,
        };
      }
      const prof = profileMap.get(assigneeId);
      return {
        id: assigneeId,
        name: prof?.full_name || "Chưa đặt tên",
        avatarUrl: prof?.avatar_url || null,
        total: counts.total,
        completed: counts.completed,
        overdue: counts.overdue,
        isUnassigned: false,
      };
    })
    .sort((a, b) => {
      // Ưu tiên "Chưa gán" lên trước nếu có task chưa gán, hoặc sort theo total desc
      if (a.isUnassigned && a.total > 0) return -1;
      if (b.isUnassigned && b.total > 0) return 1;
      return b.total - a.total;
    });

  const unassignedTasksCount = assigneeMap.get(null)?.total ?? 0;

  // Đếm members (unique profiles có ít nhất 1 task được gán)
  const uniqueMembers = new Set(tasksWithEffective.map(t => t.assignee_id).filter(Boolean));

  return {
    totalProjects: projectList.length,
    totalTasks: tasksWithEffective.length,
    totalMembers: uniqueMembers.size,
    unassignedTasksCount,
    tasksByStatus,
    projectProgress,
    upcomingDeadlines,
    overdueTasks,
    tasksByDepartment,
    tasksByAssignee,
  };
}
