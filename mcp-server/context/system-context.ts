import type { SupabaseClient } from "@supabase/supabase-js";
import { getDashboardStats } from "@/lib/data/dashboard";
import { listDocumentTemplates } from "@/lib/data/document-templates";
import { listProjectTemplates } from "@/lib/data/project-templates";
import { sanitizeData } from "../security/sanitize";

export interface UserContextFilter {
  id: string;
  role: "admin" | "pm" | "member";
  fullName?: string | null;
}

export interface SystemContextResult {
  jsonContext: string;
  allowedProjectNames: string[];
  role: "admin" | "pm" | "member";
  userName: string;
  hasAccessToProjects: boolean;
}

/**
 * Trích xuất bức tranh dữ liệu thời gian thực của hệ thống PMTask:
 * - Có phân quyền chặt chẽ (RBAC) theo vai trò Admin / PM / Member.
 * - Admin: Xem toàn bộ dữ liệu tất cả dự án trong hệ thống.
 * - PM / Member: CHỈ xem các dự án & đầu việc mà họ trực tiếp làm PM, làm thành viên (project_members) hoặc được phân công đầu việc.
 */
export async function getComprehensiveSystemContext(
  supabase: SupabaseClient,
  userInfo?: UserContextFilter,
): Promise<SystemContextResult> {
  const role = userInfo?.role || "admin";
  const userId = userInfo?.id;
  const userName = userInfo?.fullName || "Người dùng";

  // 1. Xác định phạm vi dự án được phép truy cập nếu không phải Admin
  let allowedProjectIds: Set<string> | null = null;

  if (role !== "admin" && userId) {
    const [
      { data: pmProjects },
      { data: memberProjects },
      { data: assignedTaskProjects },
    ] = await Promise.all([
      supabase.from("projects").select("id").eq("pm_id", userId),
      supabase.from("project_members").select("project_id").eq("user_id", userId),
      supabase.from("tasks").select("project_id").eq("assignee_id", userId),
    ]);

    allowedProjectIds = new Set<string>();
    for (const p of pmProjects || []) allowedProjectIds.add(p.id);
    for (const m of memberProjects || []) allowedProjectIds.add(m.project_id);
    for (const t of assignedTaskProjects || []) allowedProjectIds.add(t.project_id);
  }

  // 2. Fetch dữ liệu từ Supabase
  const [
    { data: allProjects },
    { data: allPhases },
    { data: allTasks },
    { data: contacts },
    { data: allProfiles },
    documentTemplates,
    projectTemplates,
    dashboardStats,
  ] = await Promise.all([
    supabase
      .from("projects")
      .select("id, code, name, partner_name, status, planned_start, planned_end, pm_id")
      .order("created_at", { ascending: false }),
    supabase
      .from("phases")
      .select("id, project_id, order_index, name")
      .order("order_index", { ascending: true }),
    supabase
      .from("tasks_with_computed_status")
      .select("id, phase_id, project_id, title, department, assignee_id, status, effective_status, priority, planned_start, deadline, note")
      .is("parent_task_id", null),
    supabase
      .from("task_contacts")
      .select("task_id, contact_name, organization, contact_info"),
    supabase
      .from("profiles")
      .select("id, full_name"),
    listDocumentTemplates(supabase),
    listProjectTemplates(supabase),
    getDashboardStats(supabase),
  ]);

  // Profile map (Id -> Tên)
  const profileMap = new Map<string, string>();
  for (const pr of allProfiles || []) {
    profileMap.set(pr.id, pr.full_name || "");
  }

  // Filter projects by permission
  const filteredProjects = (allProjects || []).filter((p) => {
    if (!allowedProjectIds) return true;
    return allowedProjectIds.has(p.id);
  });

  const allowedProjectNames = filteredProjects.map((p) => p.name);
  const activeProjectIdSet = new Set(filteredProjects.map((p) => p.id));

  // Filter phases and tasks
  const filteredPhases = (allPhases || []).filter((ph) => activeProjectIdSet.has(ph.project_id));
  const filteredTasks = (allTasks || []).filter((t) => activeProjectIdSet.has(t.project_id));

  // Group contacts by task
  const contactsByTaskId = new Map<string, string[]>();
  for (const c of contacts || []) {
    const list = contactsByTaskId.get(c.task_id) || [];
    list.push(`${c.contact_name} (${c.organization || "N/A"}: ${c.contact_info || "N/A"})`);
    contactsByTaskId.set(c.task_id, list);
  }

  // Group tasks by phase
  const tasksByPhaseId = new Map<string, any[]>();
  let myAssignedTotal = 0;
  let myAssignedCompleted = 0;
  let myAssignedOverdue = 0;

  for (const t of filteredTasks) {
    const isMyTask = Boolean(userId && t.assignee_id === userId);
    if (isMyTask) {
      myAssignedTotal++;
      if (t.status === "completed") myAssignedCompleted++;
      if (t.effective_status === "overdue") myAssignedOverdue++;
    }

    const list = tasksByPhaseId.get(t.phase_id) || [];
    list.push({
      id: t.id,
      title: t.title,
      department: t.department,
      assignee: profileMap.get(t.assignee_id) || (t.assignee_id ? "Đã gán" : "Chưa gán"),
      isAssignedToCurrentUser: isMyTask,
      status: t.status,
      effectiveStatus: t.effective_status,
      priority: t.priority,
      plannedStart: t.planned_start,
      deadline: t.deadline,
      note: t.note,
      contacts: contactsByTaskId.get(t.id) || [],
    });
    tasksByPhaseId.set(t.phase_id, list);
  }

  // Group phases by project
  const phasesByProjectId = new Map<string, any[]>();
  for (const ph of filteredPhases) {
    const list = phasesByProjectId.get(ph.project_id) || [];
    list.push({
      id: ph.id,
      order: ph.order_index,
      name: ph.name,
      tasks: tasksByPhaseId.get(ph.id) || [],
    });
    phasesByProjectId.set(ph.project_id, list);
  }

  // Build structured summary
  const projectSummaries = filteredProjects.map((p) => {
    const projPhases = phasesByProjectId.get(p.id) || [];
    let totalTasks = 0;
    let completedTasks = 0;
    let overdueTasks = 0;

    for (const ph of projPhases) {
      for (const t of ph.tasks) {
        totalTasks++;
        if (t.status === "completed") completedTasks++;
        if (t.effectiveStatus === "overdue") overdueTasks++;
      }
    }

    const percent = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

    return {
      id: p.id,
      name: p.name,
      code: p.code,
      partner: p.partner_name,
      status: p.status,
      isPM: userId ? p.pm_id === userId : false,
      plannedStart: p.planned_start,
      plannedEnd: p.planned_end,
      progress: `${percent}% (${completedTasks}/${totalTasks} việc, ${overdueTasks} việc quá hạn)`,
      phases: projPhases.map((ph: any) => ({
        phaseName: `GĐ ${ph.order}: ${ph.name}`,
        tasks: ph.tasks.map((t: any) => ({
          taskId: t.id,
          title: t.title,
          department: t.department || "Chưa gán",
          assignee: t.assignee,
          isAssignedToCurrentUser: t.isAssignedToCurrentUser,
          status: t.status,
          effectiveStatus: t.effectiveStatus,
          deadline: t.deadline || "Chưa đặt",
          contacts: t.contacts.length > 0 ? t.contacts.join("; ") : undefined,
          note: t.note || undefined,
        })),
      })),
    };
  });

  const sanitizedProjects = sanitizeData(projectSummaries);
  const sanitizedDocTemplates = sanitizeData(
    documentTemplates.map((t) => ({
      id: t.id,
      name: t.name,
      fileName: t.fileName,
      category: t.category,
    })),
  );
  const sanitizedProjectTemplates = sanitizeData(
    projectTemplates.map((pt) => ({
      id: pt.id,
      name: pt.name,
      phaseCount: pt.phaseCount,
      taskCount: pt.taskCount,
      isDefault: pt.isDefault,
    })),
  );

  // KPIs: Nếu là Admin thì lấy KPI toàn công ty, nếu là PM/Member thì lấy KPI trong phạm vi được giao
  const kpis =
    role === "admin"
      ? {
          scope: "Toàn bộ hệ thống (Admin)",
          totalProjects: dashboardStats.totalProjects,
          totalTasks: dashboardStats.totalTasks,
          totalOverdue: dashboardStats.overdueTasks.length,
          departmentDistribution: dashboardStats.tasksByDepartment,
        }
      : {
          scope: `Cá nhân & Dự án được phân quyền (${userName})`,
          myAccessibleProjectsCount: filteredProjects.length,
          myAssignedTasksCount: myAssignedTotal,
          myAssignedCompletedTasks: myAssignedCompleted,
          myAssignedOverdueTasks: myAssignedOverdue,
          myAssignedPendingTasks: myAssignedTotal - myAssignedCompleted,
        };

  const jsonContext = JSON.stringify(
    {
      currentUser: {
        name: userName,
        role: role,
        accessibleProjectsCount: filteredProjects.length,
      },
      kpis,
      accessibleProjects: sanitizedProjects,
      documentTemplatesLibrary: sanitizedDocTemplates,
      projectWorkflowTemplates: sanitizedProjectTemplates,
    },
    null,
    2,
  );

  return {
    jsonContext,
    allowedProjectNames,
    role,
    userName,
    hasAccessToProjects: filteredProjects.length > 0,
  };
}
