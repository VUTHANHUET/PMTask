import type { SupabaseClient } from "@supabase/supabase-js";
import type { TaskStatus } from "@/lib/constants/task-status";
import type { TaskContact } from "@/lib/data/tasks";

export interface ProjectListItem {
  id: string;
  code: string | null;
  name: string;
  partnerName: string | null;
  status: string;
  plannedStart: string | null;
  plannedEnd: string | null;
  totalTasks: number;
  completedTasks: number;
}

/**
 * Danh sách project user hiện tại được thấy (RLS đã lọc sẵn). Đếm task total/completed
 * bằng cách gom trong JS thay vì SQL aggregate — chấp nhận được ở quy mô MVP (vài chục task/
 * project); nếu dữ liệu lớn hơn nên thay bằng view có COUNT() trong Postgres.
 */
export async function listProjects(
  supabase: SupabaseClient,
): Promise<ProjectListItem[]> {
  const { data: projects, error } = await supabase
    .from("projects")
    .select("id, code, name, partner_name, status, planned_start, planned_end")
    .order("created_at", { ascending: false });

  if (error || !projects) return [];

  const { data: tasks } = await supabase.from("tasks").select("project_id, status");

  const progressByProject = new Map<string, { total: number; completed: number }>();
  for (const t of tasks ?? []) {
    const entry = progressByProject.get(t.project_id) ?? { total: 0, completed: 0 };
    entry.total += 1;
    if (t.status === "completed") entry.completed += 1;
    progressByProject.set(t.project_id, entry);
  }

  return projects.map((p) => {
    const progress = progressByProject.get(p.id) ?? { total: 0, completed: 0 };
    return {
      id: p.id,
      code: p.code,
      name: p.name,
      partnerName: p.partner_name,
      status: p.status,
      plannedStart: p.planned_start,
      plannedEnd: p.planned_end,
      totalTasks: progress.total,
      completedTasks: progress.completed,
    };
  });
}

export interface TaskRow {
  id: string;
  title: string;
  department: string | null;
  assigneeId: string | null;
  assigneeName: string | null;
  assigneeAvatarUrl?: string | null;
  assigneeDepartment?: string | null;
  assigneeRole?: string | null;
  status: TaskStatus;
  effectiveStatus: TaskStatus;
  priority: string;
  plannedStart: string | null;
  deadline: string | null;
  note: string | null;
  orderIndex?: number;
  contacts: TaskContact[];
}

export interface PhaseWithTasks {
  id: string;
  name: string;
  orderIndex: number;
  tasks: TaskRow[];
}

export interface ProjectDetail {
  id: string;
  code: string | null;
  name: string;
  partnerName: string | null;
  status: string;
  pmId: string;
  phases: PhaseWithTasks[];
}

/** Chi tiết project: giai đoạn + task, tên người phụ trách lấy qua RPC rút gọn (không lộ email). */
export async function getProjectDetail(
  supabase: SupabaseClient,
  projectId: string,
): Promise<ProjectDetail | null> {
  const { data: project, error } = await supabase
    .from("projects")
    .select("id, code, name, partner_name, status, pm_id")
    .eq("id", projectId)
    .single();

  if (error || !project) return null;

  const [
    { data: phases, error: phasesError },
    { data: taskRows, error: taskRowsError },
    { data: teammates },
    { data: allContacts },
  ] = await Promise.all([
    supabase
      .from("phases")
      .select("id, name, order_index")
      .eq("project_id", projectId)
      .order("order_index", { ascending: true }),
    supabase
      .from("tasks_with_computed_status")
      .select(
        "id, phase_id, title, department, assignee_id, status, effective_status, priority, planned_start, deadline, note, ref_ticket, created_at",
      )
      .eq("project_id", projectId)
      .order("created_at", { ascending: true }),
    supabase.rpc("list_project_teammates", { p_project_id: projectId }),
    supabase
      .from("task_contacts")
      .select("id, task_id, contact_name, organization, contact_info, sort_order")
      .order("sort_order", { ascending: true }),
  ]);

  // Không nuốt lỗi lặng lẽ: nếu 1 trong 2 query này lỗi (vd view lệch schema sau migration),
  // task sẽ hiện rỗng dù DB có dữ liệu thật — log ra để thấy ngay trong log `npm run dev`.
  if (phasesError) console.error("getProjectDetail: lỗi lấy phases —", phasesError.message);
  if (taskRowsError) console.error("getProjectDetail: lỗi lấy tasks —", taskRowsError.message);

  const teammateById = new Map<
    string,
    { fullName: string | null; department: string | null; avatarUrl: string | null; role: string | null }
  >(
    (teammates ?? []).map((t: any) => [
      t.id,
      {
        fullName: t.full_name,
        department: t.department,
        avatarUrl: t.avatar_url,
        role: t.role,
      },
    ]),
  );

  // Group contacts by task_id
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

  const tasksByPhase = new Map<string, TaskRow[]>();
  for (const t of taskRows ?? []) {
    const list = tasksByPhase.get(t.phase_id) ?? [];
    const info = t.assignee_id ? teammateById.get(t.assignee_id) : null;
    const rawOrder = parseInt(t.ref_ticket || "0", 10) || 0;
    list.push({
      id: t.id,
      title: t.title,
      department: t.department,
      assigneeId: t.assignee_id,
      assigneeName: info?.fullName ?? null,
      assigneeAvatarUrl: info?.avatarUrl ?? null,
      assigneeDepartment: info?.department ?? null,
      assigneeRole: info?.role ?? null,
      status: t.status,
      effectiveStatus: t.effective_status,
      priority: t.priority ?? "medium",
      plannedStart: t.planned_start,
      deadline: t.deadline,
      note: t.note,
      orderIndex: rawOrder,
      contacts: contactsByTaskId.get(t.id) ?? [],
    });
    tasksByPhase.set(t.phase_id, list);
  }

  // Sort tasks in each phase by order_index and created_at
  for (const [, list] of tasksByPhase.entries()) {
    list.sort((a, b) => {
      const orderA = a.orderIndex || 0;
      const orderB = b.orderIndex || 0;
      if (orderA !== 0 && orderB !== 0 && orderA !== orderB) {
        return orderA - orderB;
      }
      return 0;
    });
  }

  return {
    id: project.id,
    code: project.code,
    name: project.name,
    partnerName: project.partner_name,
    status: project.status,
    pmId: project.pm_id,
    phases: (phases ?? []).map((p) => ({
      id: p.id,
      name: p.name,
      orderIndex: p.order_index,
      tasks: tasksByPhase.get(p.id) ?? [],
    })),
  };
}

export async function getDefaultOrgId(supabase: SupabaseClient): Promise<string | null> {
  const { data } = await supabase.from("organizations").select("id").limit(1).single();
  return data?.id ?? null;
}

export interface CreateProjectFromTemplatesInput {
  name: string;
  partnerName?: string;
  code?: string;
  plannedStart?: string;
  plannedEnd?: string;
  pmId: string;
  orgId: string;
  projectTemplateId?: string;
}

/**
 * Tạo project + tự sinh các giai đoạn/task chuẩn từ phase_templates/task_templates.
 *
 * QUAN TRỌNG: sinh `id` ở phía code (crypto.randomUUID()) thay vì dựa vào `.select().single()`
 * sau `.insert()`. Lý do: policy SELECT của `projects` tự tham chiếu ngược lại chính bảng
 * `projects` (qua `is_project_pm()`), và khi PostgREST yêu cầu `RETURNING` ngay sau INSERT,
 * Postgres đánh giá sai policy này cho dòng vừa tạo trong cùng transaction — insert bị chặn
 * dù mọi điều kiện phân quyền đều đúng (đã debug + xác nhận qua REST API thật, xem lịch sử
 * trò chuyện lúc phát sinh lỗi "new row violates row-level security policy for table projects").
 * Áp dụng luôn cho `phases` để nhất quán, tránh lặp lại kiểu lỗi này.
 */
export async function createProjectFromTemplates(
  supabase: SupabaseClient,
  input: CreateProjectFromTemplatesInput,
): Promise<{ projectId: string } | { error: string }> {
  const projectId = crypto.randomUUID();

  const { error: projectError } = await supabase.from("projects").insert({
    id: projectId,
    org_id: input.orgId,
    name: input.name,
    partner_name: input.partnerName || null,
    code: input.code || null,
    planned_start: input.plannedStart || null,
    planned_end: input.plannedEnd || null,
    pm_id: input.pmId,
    created_by: input.pmId,
  });

  if (projectError) {
    return { error: projectError.message };
  }

  // Xác định project_template_id
  let targetTemplateId = input.projectTemplateId;
  if (!targetTemplateId) {
    const { data: defaultTmpl } = await supabase
      .from("project_templates")
      .select("id")
      .eq("is_default", true)
      .limit(1)
      .single();
    targetTemplateId = defaultTmpl?.id;
  }

  let phaseQuery = supabase
    .from("phase_templates")
    .select(
      "id, order_index, name, task_templates(id, order_index, title, description, default_department)",
    )
    .order("order_index", { ascending: true });

  if (targetTemplateId) {
    phaseQuery = phaseQuery.eq("project_template_id", targetTemplateId);
  }

  const { data: phaseTemplates, error: phaseTemplatesError } = await phaseQuery;

  if (phaseTemplatesError) {
    console.error(
      "createProjectFromTemplates: lỗi lấy phase_templates —",
      phaseTemplatesError.message,
    );
  }

  for (const pt of phaseTemplates ?? []) {
    const phaseId = crypto.randomUUID();

    const { error: phaseError } = await supabase.from("phases").insert({
      id: phaseId,
      project_id: projectId,
      template_id: pt.id,
      name: pt.name,
      order_index: pt.order_index,
    });

    if (phaseError) {
      console.error("createProjectFromTemplates: lỗi tạo phase —", phaseError.message);
      continue;
    }

    const taskTemplates = [...(pt.task_templates ?? [])].sort(
      (a, b) => a.order_index - b.order_index,
    );
    if (taskTemplates.length === 0) continue;

    const { error: tasksError } = await supabase.from("tasks").insert(
      taskTemplates.map((tt) => ({
        phase_id: phaseId,
        project_id: projectId,
        template_id: tt.id,
        title: tt.title,
        description: tt.description,
        department: tt.default_department,
        created_by: input.pmId,
      })),
    );

    if (tasksError) {
      console.error("createProjectFromTemplates: lỗi tạo task —", tasksError.message);
    }
  }

  return { projectId };
}

export interface Teammate {
  id: string;
  fullName: string | null;
  department: string | null;
  avatarUrl?: string | null;
  role?: string | null;
  projectRole?: "pm" | "sub_pm" | "member";
}

/** Lấy danh sách user IDs giữ vai trò Sub-PM trong dự án */
export async function getProjectSubPmIds(
  supabase: SupabaseClient,
  projectId: string,
): Promise<string[]> {
  const { data } = await supabase
    .from("app_settings")
    .select("value")
    .eq("key", `project_sub_pms:${projectId}`)
    .maybeSingle();

  if (!data?.value) return [];
  try {
    const parsed = JSON.parse(data.value);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

/** Cập nhật role của thành viên trong dự án ('sub_pm' | 'member') */
export async function setProjectMemberRole(
  supabase: SupabaseClient,
  projectId: string,
  userId: string,
  role: "sub_pm" | "member",
): Promise<{ error: string | null }> {
  const currentSubPmIds = await getProjectSubPmIds(supabase, projectId);
  let updatedSubPmIds: string[];

  if (role === "sub_pm") {
    updatedSubPmIds = Array.from(new Set([...currentSubPmIds, userId]));
  } else {
    updatedSubPmIds = currentSubPmIds.filter((id) => id !== userId);
  }

  const { error } = await supabase.from("app_settings").upsert({
    key: `project_sub_pms:${projectId}`,
    value: JSON.stringify(updatedSubPmIds),
  });

  return { error: error?.message ?? null };
}

export async function listProjectTeammates(
  supabase: SupabaseClient,
  projectId: string,
): Promise<Teammate[]> {
  const [{ data }, { data: project }, subPmIds] = await Promise.all([
    supabase.rpc("list_project_teammates", {
      p_project_id: projectId,
    }),
    supabase.from("projects").select("pm_id").eq("id", projectId).single(),
    getProjectSubPmIds(supabase, projectId),
  ]);

  const pmId = project?.pm_id;

  return (data ?? []).map(
    (t: { id: string; full_name: string | null; department: string | null; avatar_url: string | null; role: string | null }) => {
      let projectRole: "pm" | "sub_pm" | "member" = "member";
      if (t.id === pmId) {
        projectRole = "pm";
      } else if (subPmIds.includes(t.id)) {
        projectRole = "sub_pm";
      }

      return {
        id: t.id,
        fullName: t.full_name,
        department: t.department,
        avatarUrl: t.avatar_url,
        role: t.role,
        projectRole,
      };
    },
  );
}

/** Thêm user đã có tài khoản vào project bằng email — chỉ pm/admin gọi được (enforce trong RPC + RLS). */
export async function addProjectMember(
  supabase: SupabaseClient,
  projectId: string,
  email: string,
): Promise<{ error: string | null }> {
  const { data: found, error: rpcError } = await supabase
    .rpc("find_addable_user_by_email", { p_email: email })
    .maybeSingle();

  // Cast tường minh: chưa có database.types.ts (sinh qua `npm run gen:types` sau khi link
  // project thật), nên PostgREST RPC chưa suy được kiểu trả về chính xác từ schema.
  const foundUser = found as { id: string; full_name: string | null } | null;

  if (rpcError || !foundUser) {
    return { error: "Không tìm thấy user với email này, hoặc bạn không có quyền thêm." };
  }

  const { error } = await supabase
    .from("project_members")
    .insert({ project_id: projectId, user_id: foundUser.id });

  if (error) {
    return {
      error: error.code === "23505" ? "User này đã ở trong dự án." : error.message,
    };
  }

  return { error: null };
}

export interface AddableUser {
  id: string;
  fullName: string | null;
  department: string | null;
  avatarUrl?: string | null;
}

/** Gợi ý autocomplete theo tên (hoặc email) — chỉ pm/admin gọi được (enforce trong RPC), tối đa 8 kết quả. */
export async function searchAddableUsers(
  supabase: SupabaseClient,
  query: string,
): Promise<AddableUser[]> {
  if (!query.trim()) return [];

  const { data } = await supabase.rpc("search_addable_users", { p_query: query.trim() });

  return (data ?? []).map(
    (u: { id: string; full_name: string | null; department: string | null; avatar_url: string | null }) => ({
      id: u.id,
      fullName: u.full_name,
      department: u.department,
      avatarUrl: u.avatar_url,
    }),
  );
}

/** Thêm thành viên bằng id đã chọn từ gợi ý autocomplete (bỏ qua bước tìm theo email). */
export async function addProjectMemberById(
  supabase: SupabaseClient,
  projectId: string,
  userId: string,
): Promise<{ error: string | null }> {
  const { error } = await supabase
    .from("project_members")
    .insert({ project_id: projectId, user_id: userId });

  if (error) {
    return {
      error: error.code === "23505" ? "User này đã ở trong dự án." : error.message,
    };
  }

  return { error: null };
}

/** Xoá project — phases/tasks/task_status_history/attachments/comments tự xoá theo (ON DELETE CASCADE). */
export async function deleteProject(
  supabase: SupabaseClient,
  projectId: string,
): Promise<{ error: string | null }> {
  const { error } = await supabase.from("projects").delete().eq("id", projectId);
  return { error: error?.message ?? null };
}
