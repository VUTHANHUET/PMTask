import type { SupabaseClient } from "@supabase/supabase-js";
import { getDashboardStats } from "@/lib/data/dashboard";
import { sanitizeData } from "../security/sanitize";

export async function getDashboardKpis(supabase: SupabaseClient) {
  const stats = await getDashboardStats(supabase);
  return sanitizeData({
    totalProjects: stats.totalProjects,
    totalTasks: stats.totalTasks,
    overdueTasksCount: stats.overdueTasks.length,
    taskStatusDistribution: stats.tasksByStatus,
    departmentWorkload: stats.tasksByDepartment,
    projectProgress: stats.projectProgress.map((p) => ({
      name: p.name,
      code: p.code,
      partner: p.partnerName,
      progressPercentage: `${p.percent}%`,
      total: p.total,
      completed: p.completed,
      overdue: p.overdue,
    })),
    recentOverdueTasks: stats.overdueTasks.slice(0, 10).map((t) => ({
      title: t.title,
      projectName: t.projectName,
      deadline: t.deadline,
    })),
    upcomingDeadlinesNext3Days: stats.upcomingDeadlines.map((t) => ({
      title: t.title,
      projectName: t.projectName,
      deadline: t.deadline,
    })),
  });
}
