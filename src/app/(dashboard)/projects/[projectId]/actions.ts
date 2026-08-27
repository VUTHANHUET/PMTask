"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { updateTaskStatus, updateTaskPriority, updateTaskDepartment, updateTaskSchedule, assignTask, createTask, deleteTask, reorderPhaseTasks } from "@/lib/data/tasks";
import {
  addProjectMember,
  addProjectMemberById,
  searchAddableUsers,
  deleteProject,
  type AddableUser,
} from "@/lib/data/projects";
import { updateTaskStatusSchema, updateTaskPrioritySchema, updateTaskScheduleSchema, createTaskSchema } from "@/lib/validators/task.schema";
import {
  addProjectMemberSchema,
  addProjectMemberByIdSchema,
  searchMembersQuerySchema,
} from "@/lib/validators/project.schema";
import type { TaskStatus } from "@/lib/constants/task-status";
import type { TaskPriority } from "@/lib/constants/task-priority";

export interface ActionState {
  error: string | null;
}

export async function updateTaskStatusAction(
  taskId: string,
  projectId: string,
  status: TaskStatus,
) {
  const parsed = updateTaskStatusSchema.safeParse({ taskId, status });
  if (!parsed.success) return;

  const supabase = await createClient();
  await updateTaskStatus(supabase, parsed.data.taskId, parsed.data.status);
  revalidatePath(`/projects/${projectId}`);
  revalidatePath("/my-tasks");
}

export async function updateTaskPriorityAction(
  taskId: string,
  projectId: string,
  priority: TaskPriority,
) {
  const parsed = updateTaskPrioritySchema.safeParse({ taskId, priority });
  if (!parsed.success) return;

  const supabase = await createClient();
  await updateTaskPriority(supabase, parsed.data.taskId, parsed.data.priority);
  revalidatePath(`/projects/${projectId}`);
  revalidatePath("/my-tasks");
}

export async function updateTaskDepartmentAction(
  taskId: string,
  projectId: string,
  department: string | null,
) {
  const supabase = await createClient();
  await updateTaskDepartment(supabase, taskId, department);
  revalidatePath(`/projects/${projectId}`);
  revalidatePath(`/projects/${projectId}/tasks/${taskId}`);
  revalidatePath("/my-tasks");
}

export async function updateTaskScheduleAction(
  taskId: string,
  projectId: string,
  plannedStart: string | null,
  deadline: string | null,
) {
  const parsed = updateTaskScheduleSchema.safeParse({
    taskId,
    plannedStart: plannedStart ?? "",
    deadline: deadline ?? "",
  });
  if (!parsed.success) return;

  const supabase = await createClient();
  await updateTaskSchedule(
    supabase,
    parsed.data.taskId,
    parsed.data.plannedStart || null,
    parsed.data.deadline || null,
  );
  revalidatePath(`/projects/${projectId}`);
  revalidatePath("/my-tasks");
}

export async function updateTaskDeadlineAction(
  taskId: string,
  projectId: string,
  deadline: string | null,
) {
  const supabase = await createClient();
  await updateTaskSchedule(supabase, taskId, undefined, deadline);
  revalidatePath(`/projects/${projectId}`);
  revalidatePath("/my-tasks");
}

export async function assignTaskAction(
  taskId: string,
  projectId: string,
  assigneeId: string | null,
) {
  const supabase = await createClient();
  await assignTask(supabase, taskId, assigneeId);
  revalidatePath(`/projects/${projectId}`);
  revalidatePath("/my-tasks");
}

export async function addMemberAction(
  projectId: string,
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const supabase = await createClient();

  // Ưu tiên userId nếu người dùng đã chọn từ gợi ý autocomplete — bỏ qua bước tra email.
  const byId = addProjectMemberByIdSchema.safeParse({ userId: formData.get("userId") });
  if (byId.success) {
    const { error } = await addProjectMemberById(supabase, projectId, byId.data.userId);
    if (error) return { error };
    revalidatePath(`/projects/${projectId}`);
    return { error: null };
  }

  // Không chọn gợi ý — coi giá trị đã gõ là email, tra chính xác như trước.
  const parsed = addProjectMemberSchema.safeParse({ email: formData.get("query") });
  if (!parsed.success) {
    return { error: "Nhập email chính xác hoặc chọn 1 gợi ý theo tên." };
  }

  const { error } = await addProjectMember(supabase, projectId, parsed.data.email);
  if (error) return { error };

  revalidatePath(`/projects/${projectId}`);
  return { error: null };
}

/** Gọi trực tiếp từ client (không qua form) để lấy gợi ý autocomplete khi gõ tên/email. */
export async function searchMembersAction(query: string): Promise<AddableUser[]> {
  const parsed = searchMembersQuerySchema.safeParse(query);
  if (!parsed.success) return [];

  const supabase = await createClient();
  return searchAddableUsers(supabase, parsed.data);
}

export async function addTaskAction(
  phaseId: string,
  projectId: string,
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Phiên đăng nhập đã hết hạn, vui lòng tải lại trang." };

  const parsed = createTaskSchema.safeParse({
    phaseId,
    projectId,
    title: formData.get("title"),
    department: formData.get("department"),
    assigneeId: formData.get("assigneeId"),
    plannedStart: formData.get("plannedStart"),
    deadline: formData.get("deadline"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dữ liệu không hợp lệ." };
  }

  const { error } = await createTask(supabase, {
    phaseId: parsed.data.phaseId,
    projectId: parsed.data.projectId,
    title: parsed.data.title,
    department: parsed.data.department,
    assigneeId: parsed.data.assigneeId || null,
    plannedStart: parsed.data.plannedStart,
    deadline: parsed.data.deadline,
    createdBy: user.id,
  });

  if (error) return { error };

  revalidatePath(`/projects/${projectId}`);
  return { error: null };
}

import { setProjectMemberRole, getProjectSubPmIds } from "@/lib/data/projects";

export async function updateProjectMemberRoleAction(
  projectId: string,
  memberUserId: string,
  newRole: "sub_pm" | "member",
): Promise<{ error: string | null }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Chưa đăng nhập." };

  const [{ data: profile }, { data: project }] = await Promise.all([
    supabase.from("profiles").select("role").eq("id", user.id).single(),
    supabase.from("projects").select("pm_id").eq("id", projectId).single(),
  ]);

  const isAdmin = profile?.role === "admin";
  const isProjectPm = project?.pm_id === user.id;

  if (!isAdmin && !isProjectPm) {
    return { error: "Chỉ Quản lý dự án (PM) hoặc Quản trị viên mới có quyền gán Sub-PM." };
  }

  const { error } = await setProjectMemberRole(supabase, projectId, memberUserId, newRole);
  if (error) return { error };

  revalidatePath(`/projects/${projectId}`);
  return { error: null };
}

export async function deleteTaskAction(taskId: string, projectId: string) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return;

  const [{ data: profile }, { data: project }] = await Promise.all([
    supabase.from("profiles").select("role").eq("id", user.id).single(),
    supabase.from("projects").select("pm_id").eq("id", projectId).single(),
  ]);

  const isAdmin = profile?.role === "admin";
  const isProjectPm = project?.pm_id === user.id;

  if (!isAdmin && !isProjectPm) {
    throw new Error("Phó PM (Sub-PM) và thành viên không có quyền xoá đầu việc.");
  }

  await deleteTask(supabase, taskId);
  revalidatePath(`/projects/${projectId}`);
  revalidatePath("/my-tasks");
}

export async function reorderPhaseTasksAction(
  phaseId: string,
  projectId: string,
  orderedTaskIds: string[],
) {
  const supabase = await createClient();
  await reorderPhaseTasks(supabase, phaseId, orderedTaskIds);
  revalidatePath(`/projects/${projectId}`);
}

export async function deleteProjectAction(projectId: string) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return;

  const [{ data: profile }, { data: project }] = await Promise.all([
    supabase.from("profiles").select("role").eq("id", user.id).single(),
    supabase.from("projects").select("pm_id").eq("id", projectId).single(),
  ]);

  const isAdmin = profile?.role === "admin";
  const isProjectPm = project?.pm_id === user.id;

  if (!isAdmin && !isProjectPm) {
    throw new Error("Phó PM (Sub-PM) và thành viên không có quyền xoá dự án.");
  }

  await deleteProject(supabase, projectId);
  revalidatePath("/projects");
  redirect("/projects");
}
