import type { SupabaseClient } from "@supabase/supabase-js";
import type { TaskStatus } from "@/lib/constants/task-status";
import { computeEffectiveStatus } from "@/lib/utils/task-status";

export async function updateTaskStatus(
  supabase: SupabaseClient,
  taskId: string,
  status: TaskStatus,
): Promise<{ error: string | null }> {
  const { error } = await supabase.from("tasks").update({ status }).eq("id", taskId);
  return { error: error?.message ?? null };
}

export async function assignTask(
  supabase: SupabaseClient,
  taskId: string,
  assigneeId: string | null,
): Promise<{ error: string | null }> {
  const { error } = await supabase
    .from("tasks")
    .update({ assignee_id: assigneeId })
    .eq("id", taskId);
  return { error: error?.message ?? null };
}

interface CreateTaskInput {
  phaseId: string;
  projectId: string;
  title: string;
  department?: string | null;
  assigneeId?: string | null;
  plannedStart?: string | null;
  deadline?: string | null;
  createdBy: string;
}

export async function createTask(
  supabase: SupabaseClient,
  input: CreateTaskInput,
): Promise<{ error: string | null }> {
  // Lấy order_index lớn nhất hiện tại trong phase này để đặt task mới vào CUỐI giai đoạn
  const { data: maxRow } = await supabase
    .from("tasks")
    .select("order_index")
    .eq("phase_id", input.phaseId)
    .order("order_index", { ascending: false, nullsFirst: false })
    .limit(1)
    .maybeSingle();

  const nextOrderIndex = (maxRow?.order_index ?? 0) + 1;

  const { error } = await supabase.from("tasks").insert({
    phase_id: input.phaseId,
    project_id: input.projectId,
    title: input.title,
    department: input.department || null,
    assignee_id: input.assigneeId || null,
    planned_start: input.plannedStart || null,
    deadline: input.deadline || null,
    created_by: input.createdBy,
    order_index: nextOrderIndex,
  });
  return { error: error?.message ?? null };
}

export async function reorderPhaseTasks(
  supabase: SupabaseClient,
  phaseId: string,
  orderedTaskIds: string[],
): Promise<{ error: string | null }> {
  for (let i = 0; i < orderedTaskIds.length; i++) {
    const taskId = orderedTaskIds[i];
    const { error } = await supabase
      .from("tasks")
      .update({ order_index: i + 1 })
      .eq("id", taskId)
      .eq("phase_id", phaseId);
    if (error) return { error: error.message };
  }
  return { error: null };
}

export async function deleteTask(
  supabase: SupabaseClient,
  taskId: string,
): Promise<{ error: string | null }> {
  const { error } = await supabase.from("tasks").delete().eq("id", taskId);
  return { error: error?.message ?? null };
}

/** planned_start/deadline dùng để vẽ Gantt — xem components/tasks/gantt-chart.tsx. */
export async function updateTaskSchedule(
  supabase: SupabaseClient,
  taskId: string,
  plannedStart?: string | null,
  deadline?: string | null,
): Promise<{ error: string | null }> {
  // Chỉ cập nhật field được truyền (undefined = giữ nguyên giá trị cũ).
  const updates: Record<string, string | null> = {};
  if (plannedStart !== undefined) updates.planned_start = plannedStart;
  if (deadline !== undefined) updates.deadline = deadline;

  const { error } = await supabase
    .from("tasks")
    .update(updates)
    .eq("id", taskId);
  return { error: error?.message ?? null };
}

// ===== Đầu mối phối hợp (task_contacts, 1-N, max 3) =====

export interface TaskContact {
  id: string;
  taskId: string;
  contactName: string;
  organization: string;
  contactInfo: string;
  sortOrder: number;
}

export async function getTaskContacts(
  supabase: SupabaseClient,
  taskId: string,
): Promise<TaskContact[]> {
  const { data, error } = await supabase
    .from("task_contacts")
    .select("id, task_id, contact_name, organization, contact_info, sort_order")
    .eq("task_id", taskId)
    .order("sort_order", { ascending: true });

  if (error || !data) return [];
  return data.map((c) => ({
    id: c.id,
    taskId: c.task_id,
    contactName: c.contact_name,
    organization: c.organization,
    contactInfo: c.contact_info,
    sortOrder: c.sort_order,
  }));
}

export async function upsertTaskContact(
  supabase: SupabaseClient,
  input: {
    id?: string;
    taskId: string;
    contactName: string;
    organization: string;
    contactInfo: string;
    sortOrder: number;
  },
): Promise<{ error: string | null }> {
  if (input.id) {
    // Update existing
    const { error } = await supabase
      .from("task_contacts")
      .update({
        contact_name: input.contactName,
        organization: input.organization,
        contact_info: input.contactInfo,
        sort_order: input.sortOrder,
      })
      .eq("id", input.id);
    return { error: error?.message ?? null };
  }
  // Insert new
  const { error } = await supabase.from("task_contacts").insert({
    task_id: input.taskId,
    contact_name: input.contactName,
    organization: input.organization,
    contact_info: input.contactInfo,
    sort_order: input.sortOrder,
  });
  return { error: error?.message ?? null };
}

export async function deleteTaskContact(
  supabase: SupabaseClient,
  contactId: string,
): Promise<{ error: string | null }> {
  const { error } = await supabase.from("task_contacts").delete().eq("id", contactId);
  return { error: error?.message ?? null };
}

export interface TaskDetail {
  id: string;
  projectId: string;
  projectName: string;
  projectCode: string | null;
  partnerName: string | null;
  projectPmId: string;
  phaseId: string;
  phaseName: string;
  title: string;
  description: string | null;
  department: string | null;
  assigneeId: string | null;
  assigneeName: string | null;
  status: TaskStatus;
  effectiveStatus: TaskStatus;
  plannedStart: string | null;
  deadline: string | null;
  note: string | null;
  contacts: TaskContact[];
}

/** Dùng bảng tasks gốc (không phải view) để embed project/phase an toàn qua PostgREST — tính effectiveStatus ở JS. */
export async function getTaskDetail(
  supabase: SupabaseClient,
  taskId: string,
): Promise<TaskDetail | null> {
  const { data, error } = await supabase
    .from("tasks")
    .select(
      "id, project_id, phase_id, title, description, department, assignee_id, status, planned_start, deadline, note, projects(name, pm_id, code, partner_name), phases(name)",
    )
    .eq("id", taskId)
    .single();

  if (error || !data) return null;

  const project = Array.isArray(data.projects) ? data.projects[0] : data.projects;
  const phase = Array.isArray(data.phases) ? data.phases[0] : data.phases;

  let assigneeName: string | null = null;
  if (data.assignee_id) {
    const { data: teammates } = await supabase.rpc("list_project_teammates", {
      p_project_id: data.project_id,
    });
    assigneeName =
      (teammates ?? []).find(
        (t: { id: string; full_name: string | null }) => t.id === data.assignee_id,
      )?.full_name ?? null;
  }

  const contacts = await getTaskContacts(supabase, taskId);

  return {
    id: data.id,
    projectId: data.project_id,
    projectName: project?.name ?? "",
    projectCode: (project as any)?.code ?? null,
    partnerName: (project as any)?.partner_name ?? null,
    projectPmId: project?.pm_id ?? "",
    phaseId: data.phase_id,
    phaseName: phase?.name ?? "",
    title: data.title,
    description: data.description,
    department: data.department,
    assigneeId: data.assignee_id,
    assigneeName,
    status: data.status,
    effectiveStatus: computeEffectiveStatus(data.status, data.deadline),
    plannedStart: data.planned_start,
    deadline: data.deadline,
    note: data.note,
    contacts,
  };
}

export interface MyTaskRow {
  id: string;
  projectId: string;
  projectName: string;
  phaseName: string;
  title: string;
  status: TaskStatus;
  priority: string;
  deadline: string | null;
  plannedStart: string | null;
  department: string | null;
  contacts: TaskContact[];
}

/** Task được giao cho user hiện tại — dùng bảng tasks gốc (không phải view) để embed project/phase an toàn qua PostgREST. */
export async function listMyTasks(
  supabase: SupabaseClient,
  userId: string,
): Promise<MyTaskRow[]> {
  const { data, error } = await supabase
    .from("tasks")
    .select(
      "id, project_id, title, status, priority, deadline, planned_start, department, projects(name), phases(name)",
    )
    .eq("assignee_id", userId)
    .order("deadline", { ascending: true, nullsFirst: false });

  if (error || !data) return [];

  // Lấy contacts cho tất cả task cùng lúc (1 query thay vì N query)
  const taskIds = data.map((t) => t.id);
  const { data: allContacts } = await supabase
    .from("task_contacts")
    .select("id, task_id, contact_name, organization, contact_info, sort_order")
    .in("task_id", taskIds)
    .order("sort_order", { ascending: true });

  const contactsByTaskId = new Map<string, TaskContact[]>();
  for (const c of allContacts ?? []) {
    const list = contactsByTaskId.get(c.task_id) ?? [];
    list.push({
      id: c.id,
      taskId: c.task_id,
      contactName: c.contact_name,
      organization: c.organization,
      contactInfo: c.contact_info,
      sortOrder: c.sort_order,
    });
    contactsByTaskId.set(c.task_id, list);
  }

  return data.map((t) => {
    const project = Array.isArray(t.projects) ? t.projects[0] : t.projects;
    const phase = Array.isArray(t.phases) ? t.phases[0] : t.phases;
    return {
      id: t.id,
      projectId: t.project_id,
      projectName: project?.name ?? "",
      phaseName: phase?.name ?? "",
      title: t.title,
      status: t.status,
      priority: t.priority,
      deadline: t.deadline,
      plannedStart: t.planned_start,
      department: t.department,
      contacts: contactsByTaskId.get(t.id) ?? [],
    };
  });
}

export async function updateTaskPriority(
  supabase: SupabaseClient,
  taskId: string,
  priority: string,
): Promise<{ error: string | null }> {
  const { error } = await supabase.from("tasks").update({ priority }).eq("id", taskId);
  return { error: error?.message ?? null };
}

export async function updateTaskDepartment(
  supabase: SupabaseClient,
  taskId: string,
  department: string | null,
): Promise<{ error: string | null }> {
  const { error } = await supabase
    .from("tasks")
    .update({ department: department?.trim() || null })
    .eq("id", taskId);
  return { error: error?.message ?? null };
}

export interface TaskDependencyRow {
  id: string;
  dependsOnTaskId: string;
  dependsOnTitle: string;
  dependsOnStatus: TaskStatus;
  dependsOnDeadline: string | null;
  projectName: string;
}

/** Danh sách task mà task này phụ thuộc vào. */
export async function listTaskDependencies(
  supabase: SupabaseClient,
  taskId: string,
): Promise<TaskDependencyRow[]> {
  const { data, error } = await supabase
    .from("task_dependencies")
    .select("id, depends_on_task_id, tasks!task_dependencies_depends_on_task_id_fkey(title, status, deadline, projects(name))")
    .eq("task_id", taskId);

  if (error || !data) return [];

  return data.map((d) => {
    const task = Array.isArray(d.tasks) ? d.tasks[0] : d.tasks;
    const project = task?.projects
      ? Array.isArray(task.projects) ? task.projects[0] : task.projects
      : null;
    return {
      id: d.id,
      dependsOnTaskId: d.depends_on_task_id,
      dependsOnTitle: task?.title ?? "",
      dependsOnStatus: task?.status ?? "not_started",
      dependsOnDeadline: task?.deadline ?? null,
      projectName: project?.name ?? "",
    };
  });
}

/** Danh sách task phụ thuộc vào task này (chiều ngược). */
export async function listDependentTasks(
  supabase: SupabaseClient,
  taskId: string,
): Promise<TaskDependencyRow[]> {
  const { data, error } = await supabase
    .from("task_dependencies")
    .select("id, task_id, tasks!task_dependencies_task_id_fkey(title, status, deadline, projects(name))")
    .eq("depends_on_task_id", taskId);

  if (error || !data) return [];

  return data.map((d) => {
    const task = Array.isArray(d.tasks) ? d.tasks[0] : d.tasks;
    const project = task?.projects
      ? Array.isArray(task.projects) ? task.projects[0] : task.projects
      : null;
    return {
      id: d.id,
      dependsOnTaskId: d.task_id,
      dependsOnTitle: task?.title ?? "",
      dependsOnStatus: task?.status ?? "not_started",
      dependsOnDeadline: task?.deadline ?? null,
      projectName: project?.name ?? "",
    };
  });
}

export async function addTaskDependency(
  supabase: SupabaseClient,
  taskId: string,
  dependsOnTaskId: string,
  createdBy: string,
): Promise<{ error: string | null }> {
  const { error } = await supabase.from("task_dependencies").insert({
    task_id: taskId,
    depends_on_task_id: dependsOnTaskId,
    created_by: createdBy,
  });
  if (error) {
    if (error.code === "23505") return { error: "Liên kết này đã tồn tại." };
    if (error.code === "23514") return { error: "Task không thể phụ thuộc vào chính nó." };
    return { error: error.message };
  }
  return { error: null };
}

export async function removeTaskDependency(
  supabase: SupabaseClient,
  dependencyId: string,
): Promise<{ error: string | null }> {
  const { error } = await supabase.from("task_dependencies").delete().eq("id", dependencyId);
  return { error: error?.message ?? null };
}

export interface SubtaskRow {
  id: string;
  title: string;
  assigneeId: string | null;
  assigneeName: string | null;
  status: TaskStatus;
  effectiveStatus: TaskStatus;
  deadline: string | null;
}

/** Task con của 1 task — người phụ trách task cha tự tạo để theo dõi tiến độ chi tiết (xem 0022_subtasks.sql). */
export async function listSubtasks(
  supabase: SupabaseClient,
  parentTaskId: string,
  projectId: string,
): Promise<SubtaskRow[]> {
  const [{ data, error }, { data: teammates }] = await Promise.all([
    supabase
      .from("tasks")
      .select("id, title, assignee_id, status, deadline")
      .eq("parent_task_id", parentTaskId)
      .order("created_at", { ascending: true }),
    supabase.rpc("list_project_teammates", { p_project_id: projectId }),
  ]);

  if (error || !data) return [];

  const nameById = new Map<string, string | null>(
    (teammates ?? []).map((t: { id: string; full_name: string | null }) => [
      t.id,
      t.full_name,
    ]),
  );

  return data.map((t) => ({
    id: t.id,
    title: t.title,
    assigneeId: t.assignee_id,
    assigneeName: t.assignee_id ? (nameById.get(t.assignee_id) ?? null) : null,
    status: t.status,
    effectiveStatus: computeEffectiveStatus(t.status, t.deadline),
    deadline: t.deadline,
  }));
}

interface CreateSubtaskInput {
  parentTaskId: string;
  phaseId: string;
  projectId: string;
  title: string;
  plannedStart?: string | null;
  deadline?: string | null;
  createdBy: string;
}

/** Task con mặc định gán cho chính người tạo — đúng ý "tự theo dõi việc mình đang làm". */
export async function createSubtask(
  supabase: SupabaseClient,
  input: CreateSubtaskInput,
): Promise<{ error: string | null }> {
  const { error } = await supabase.from("tasks").insert({
    parent_task_id: input.parentTaskId,
    phase_id: input.phaseId,
    project_id: input.projectId,
    title: input.title,
    assignee_id: input.createdBy,
    planned_start: input.plannedStart || null,
    deadline: input.deadline || null,
    created_by: input.createdBy,
  });
  return { error: error?.message ?? null };
}
