import type { SupabaseClient } from "@supabase/supabase-js";
import { sanitizeData } from "../security/sanitize";

export interface TaskFilterOptions {
  status?: string;
  department?: string;
  isOverdue?: boolean;
  priority?: string;
  projectName?: string;
  limit?: number;
}

export async function getTasksByFilter(supabase: SupabaseClient, filters: TaskFilterOptions) {
  let query = supabase
    .from("tasks_with_computed_status")
    .select(`
      id,
      title,
      department,
      status,
      effective_status,
      priority,
      planned_start,
      deadline,
      note,
      project_id,
      projects!inner (
        name,
        code,
        partner_name
      )
    `)
    .is("parent_task_id", null);

  if (filters.status) {
    query = query.eq("status", filters.status);
  }

  if (filters.department) {
    query = query.ilike("department", `%${filters.department}%`);
  }

  if (filters.priority) {
    query = query.eq("priority", filters.priority);
  }

  if (filters.isOverdue) {
    query = query.eq("effective_status", "overdue");
  }

  if (filters.projectName) {
    query = query.ilike("projects.name", `%${filters.projectName}%`);
  }

  query = query.order("deadline", { ascending: true, nullsFirst: false }).limit(filters.limit || 50);

  const { data, error } = await query;
  if (error || !data) {
    return { error: "Lỗi lọc danh sách công việc: " + (error?.message || "") };
  }

  const result = data.map((t: any) => ({
    id: t.id,
    title: t.title,
    projectName: t.projects?.name,
    projectCode: t.projects?.code,
    partner: t.projects?.partner_name,
    department: t.department,
    status: t.status,
    effectiveStatus: t.effective_status,
    priority: t.priority,
    plannedStart: t.planned_start,
    deadline: t.deadline,
    note: t.note,
  }));

  return sanitizeData(result);
}

export async function searchDatabase(supabase: SupabaseClient, keyword: string) {
  if (!keyword || keyword.trim().length === 0) {
    return { error: "Vui lòng cung cấp từ khoá tìm kiếm." };
  }

  const cleanKw = keyword.trim();

  const [{ data: projects }, { data: tasks }] = await Promise.all([
    supabase
      .from("projects")
      .select("id, code, name, partner_name, status, planned_start, planned_end")
      .or(`name.ilike.%${cleanKw}%,partner_name.ilike.%${cleanKw}%,code.ilike.%${cleanKw}%`)
      .limit(10),
    supabase
      .from("tasks_with_computed_status")
      .select(`
        id,
        title,
        department,
        status,
        effective_status,
        deadline,
        projects (name, code)
      `)
      .or(`title.ilike.%${cleanKw}%,department.ilike.%${cleanKw}%,note.ilike.%${cleanKw}%`)
      .limit(20),
  ]);

  return sanitizeData({
    matchingProjects: (projects || []).map((p) => ({
      id: p.id,
      name: p.name,
      code: p.code,
      partner: p.partner_name,
      status: p.status,
    })),
    matchingTasks: (tasks || []).map((t: any) => ({
      id: t.id,
      title: t.title,
      projectName: t.projects?.name,
      department: t.department,
      status: t.status,
      effectiveStatus: t.effective_status,
      deadline: t.deadline,
    })),
  });
}
