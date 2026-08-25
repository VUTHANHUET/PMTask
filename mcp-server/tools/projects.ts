import type { SupabaseClient } from "@supabase/supabase-js";
import { sanitizeData } from "../security/sanitize";

export async function getProjectsSummary(supabase: SupabaseClient) {
  const { data: projects, error: projError } = await supabase
    .from("projects")
    .select("id, code, name, partner_name, status, planned_start, planned_end, created_at")
    .order("created_at", { ascending: false });

  if (projError || !projects) {
    return { error: "Không thể lấy danh sách dự án: " + (projError?.message || "") };
  }

  const { data: tasks } = await supabase
    .from("tasks")
    .select("project_id, status")
    .is("parent_task_id", null);

  const statsByProject = new Map<string, { total: number; completed: number; inProgress: number; notStarted: number }>();

  for (const t of tasks || []) {
    const s = statsByProject.get(t.project_id) || { total: 0, completed: 0, inProgress: 0, notStarted: 0 };
    s.total += 1;
    if (t.status === "completed") s.completed += 1;
    else if (t.status === "in_progress") s.inProgress += 1;
    else s.notStarted += 1;
    statsByProject.set(t.project_id, s);
  }

  const result = projects.map((p) => {
    const s = statsByProject.get(p.id) || { total: 0, completed: 0, inProgress: 0, notStarted: 0 };
    const progress = s.total > 0 ? Math.round((s.completed / s.total) * 100) : 0;
    return {
      id: p.id,
      name: p.name,
      code: p.code,
      partner: p.partner_name,
      status: p.status,
      plannedStart: p.planned_start,
      plannedEnd: p.planned_end,
      totalTasks: s.total,
      completedTasks: s.completed,
      inProgressTasks: s.inProgress,
      notStartedTasks: s.notStarted,
      progressPercentage: `${progress}%`,
    };
  });

  return sanitizeData(result);
}

export async function getProjectDetail(supabase: SupabaseClient, query: { projectId?: string; projectName?: string }) {
  let projectQuery = supabase.from("projects").select("id, code, name, partner_name, status, planned_start, planned_end");

  if (query.projectId) {
    projectQuery = projectQuery.eq("id", query.projectId);
  } else if (query.projectName) {
    projectQuery = projectQuery.ilike("name", `%${query.projectName}%`);
  } else {
    return { error: "Vui lòng cung cấp projectId hoặc projectName." };
  }

  const { data: project, error: projError } = await projectQuery.limit(1).single();
  if (projError || !project) {
    return { error: "Không tìm thấy dự án phù hợp." };
  }

  const [{ data: phases }, { data: tasks }, { data: contacts }] = await Promise.all([
    supabase.from("phases").select("id, order_index, name").eq("project_id", project.id).order("order_index"),
    supabase.from("tasks_with_computed_status").select("id, phase_id, title, department, status, effective_status, priority, deadline, planned_start, note").eq("project_id", project.id),
    supabase.from("task_contacts").select("task_id, contact_name, organization, contact_info"),
  ]);

  const contactsByTask = new Map<string, any[]>();
  for (const c of contacts || []) {
    const list = contactsByTask.get(c.task_id) || [];
    list.push({ name: c.contact_name, org: c.organization, info: c.contact_info });
    contactsByTask.set(c.task_id, list);
  }

  const tasksByPhase = new Map<string, any[]>();
  for (const t of tasks || []) {
    const list = tasksByPhase.get(t.phase_id) || [];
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
      contacts: contactsByTask.get(t.id) || [],
    });
    tasksByPhase.set(t.phase_id, list);
  }

  const fullPhases = (phases || []).map((ph) => ({
    id: ph.id,
    order: ph.order_index,
    name: ph.name,
    tasks: tasksByPhase.get(ph.id) || [],
  }));

  return sanitizeData({
    project: {
      id: project.id,
      name: project.name,
      code: project.code,
      partner: project.partner_name,
      status: project.status,
      plannedStart: project.planned_start,
      plannedEnd: project.planned_end,
    },
    phases: fullPhases,
  });
}
