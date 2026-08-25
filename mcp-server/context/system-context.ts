import type { SupabaseClient } from "@supabase/supabase-js";
import { getDashboardStats } from "@/lib/data/dashboard";
import { listDocumentTemplates } from "@/lib/data/document-templates";
import { listProjectTemplates } from "@/lib/data/project-templates";
import { sanitizeData } from "../security/sanitize";

/**
 * Trích xuất toàn bộ bức tranh dữ liệu thời gian thực của hệ thống PMTask:
 * - Tất cả các dự án (Tên, mã, đối tác, tiến độ %, thời gian)
 * - Từng giai đoạn và tất cả các đầu việc (Tiêu đề, phòng ban, trạng thái, hạn deadline, đầu mối phối hợp)
 * - Danh mục mẫu biểu đã upload & mẫu quy trình dự án
 * - Thống kê KPI tổng quan
 */
export async function getComprehensiveSystemContext(supabase: SupabaseClient): Promise<string> {
  const [
    { data: projects },
    { data: phases },
    { data: tasks },
    { data: contacts },
    documentTemplates,
    projectTemplates,
    dashboardStats,
  ] = await Promise.all([
    supabase
      .from("projects")
      .select("id, code, name, partner_name, status, planned_start, planned_end")
      .order("created_at", { ascending: false }),
    supabase
      .from("phases")
      .select("id, project_id, order_index, name")
      .order("order_index", { ascending: true }),
    supabase
      .from("tasks_with_computed_status")
      .select("id, phase_id, project_id, title, department, status, effective_status, priority, planned_start, deadline, note")
      .is("parent_task_id", null),
    supabase
      .from("task_contacts")
      .select("task_id, contact_name, organization, contact_info"),
    listDocumentTemplates(supabase),
    listProjectTemplates(supabase),
    getDashboardStats(supabase),
  ]);

  // Group contacts by task
  const contactsByTaskId = new Map<string, string[]>();
  for (const c of contacts || []) {
    const list = contactsByTaskId.get(c.task_id) || [];
    list.push(`${c.contact_name} (${c.organization || "N/A"}: ${c.contact_info || "N/A"})`);
    contactsByTaskId.set(c.task_id, list);
  }

  // Group tasks by phase
  const tasksByPhaseId = new Map<string, any[]>();
  for (const t of tasks || []) {
    const list = tasksByPhaseId.get(t.phase_id) || [];
    list.push({
      id: t.id,
      title: t.title,
      department: t.department,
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
  for (const ph of phases || []) {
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
  const projectSummaries = (projects || []).map((p) => {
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
      plannedStart: p.planned_start,
      plannedEnd: p.planned_end,
      progress: `${percent}% (${completedTasks}/${totalTasks} việc, ${overdueTasks} việc quá hạn)`,
      phases: projPhases.map((ph: any) => ({
        phaseName: `GĐ ${ph.order}: ${ph.name}`,
        tasks: ph.tasks.map((t: any) => ({
          taskId: t.id,
          title: t.title,
          department: t.department || "Chưa gán",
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

  return JSON.stringify(
    {
      kpis: {
        totalProjects: dashboardStats.totalProjects,
        totalTasks: dashboardStats.totalTasks,
        totalOverdue: dashboardStats.overdueTasks.length,
        departmentDistribution: dashboardStats.tasksByDepartment,
      },
      projects: sanitizedProjects,
      documentTemplatesLibrary: sanitizedDocTemplates,
      projectWorkflowTemplates: sanitizedProjectTemplates,
    },
    null,
    2,
  );
}
