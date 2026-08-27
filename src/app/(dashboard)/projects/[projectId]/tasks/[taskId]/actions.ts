"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import {
  updateTaskStatus,
  updateTaskDepartment,
  assignTask,
  upsertTaskContact,
  deleteTaskContact,
  updateTaskSchedule,
  deleteTask,
  createSubtask,
} from "@/lib/data/tasks";
import { createComment } from "@/lib/data/comments";
import { createAttachment, deleteAttachment } from "@/lib/data/attachments";
import {
  upsertTaskContactSchema,
  deleteTaskContactSchema,
  updateTaskScheduleSchema,
  createSubtaskSchema,
} from "@/lib/validators/task.schema";
import { createCommentSchema } from "@/lib/validators/comment.schema";
import type { TaskStatus } from "@/lib/constants/task-status";

export interface ActionState {
  error: string | null;
}

export async function updateTaskStatusAction(
  taskId: string,
  projectId: string,
  status: TaskStatus,
) {
  const supabase = await createClient();
  await updateTaskStatus(supabase, taskId, status);
  revalidatePath(`/projects/${projectId}/tasks/${taskId}`);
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
  revalidatePath(`/projects/${projectId}/tasks/${taskId}`);
  revalidatePath(`/projects/${projectId}`);
  revalidatePath("/my-tasks");
}

/** Đổi trạng thái task con — revalidate trang task CHA (khác updateTaskStatusAction) vì task con không có trang riêng. */
export async function updateSubtaskStatusAction(
  subtaskId: string,
  parentTaskId: string,
  projectId: string,
  status: TaskStatus,
) {
  const supabase = await createClient();
  await updateTaskStatus(supabase, subtaskId, status);
  revalidatePath(`/projects/${projectId}/tasks/${parentTaskId}`);
  revalidatePath("/my-tasks");
}

export async function assignTaskAction(
  taskId: string,
  projectId: string,
  assigneeId: string | null,
) {
  const supabase = await createClient();
  await assignTask(supabase, taskId, assigneeId);
  revalidatePath(`/projects/${projectId}/tasks/${taskId}`);
  revalidatePath(`/projects/${projectId}`);
}

/** Đổi người phụ trách task con — revalidate trang task CHA vì task con không có trang riêng. */
export async function assignSubtaskAction(
  subtaskId: string,
  parentTaskId: string,
  projectId: string,
  assigneeId: string | null,
) {
  const supabase = await createClient();
  await assignTask(supabase, subtaskId, assigneeId);
  revalidatePath(`/projects/${projectId}/tasks/${parentTaskId}`);
}

export async function upsertContactAction(
  taskId: string,
  projectId: string,
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = upsertTaskContactSchema.safeParse({
    contactId: formData.get("contactId") ?? undefined,
    taskId,
    contactName: formData.get("contactName") ?? undefined,
    organization: formData.get("organization") ?? undefined,
    contactInfo: formData.get("contactInfo") ?? undefined,
    sortOrder: formData.get("sortOrder") ?? 0,
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dữ liệu không hợp lệ." };
  }

  const supabase = await createClient();
  const { error } = await upsertTaskContact(supabase, {
    id: parsed.data.contactId || undefined,
    taskId: parsed.data.taskId,
    contactName: parsed.data.contactName || "",
    organization: parsed.data.organization || "",
    contactInfo: parsed.data.contactInfo || "",
    sortOrder: parsed.data.sortOrder,
  });
  if (error) return { error };

  revalidatePath(`/projects/${projectId}/tasks/${taskId}`);
  revalidatePath(`/projects/${projectId}`);
  return { error: null };
}

export async function deleteContactAction(
  contactId: string,
  taskId: string,
  projectId: string,
) {
  const parsed = deleteTaskContactSchema.safeParse({ contactId });
  if (!parsed.success) return;

  const supabase = await createClient();
  await deleteTaskContact(supabase, parsed.data.contactId);
  revalidatePath(`/projects/${projectId}/tasks/${taskId}`);
  revalidatePath(`/projects/${projectId}`);
}

export async function updateScheduleAction(
  taskId: string,
  projectId: string,
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = updateTaskScheduleSchema.safeParse({
    taskId,
    plannedStart: formData.get("plannedStart"),
    deadline: formData.get("deadline"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dữ liệu không hợp lệ." };
  }

  const supabase = await createClient();
  const { error } = await updateTaskSchedule(
    supabase,
    parsed.data.taskId,
    parsed.data.plannedStart || null,
    parsed.data.deadline || null,
  );
  if (error) return { error };

  revalidatePath(`/projects/${projectId}/tasks/${taskId}`);
  revalidatePath(`/projects/${projectId}`);
  return { error: null };
}

export async function addSubtaskAction(
  parentTaskId: string,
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

  const parsed = createSubtaskSchema.safeParse({
    parentTaskId,
    phaseId,
    projectId,
    title: formData.get("title"),
    plannedStart: formData.get("plannedStart"),
    deadline: formData.get("deadline"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dữ liệu không hợp lệ." };
  }

  const { error } = await createSubtask(supabase, {
    parentTaskId: parsed.data.parentTaskId,
    phaseId: parsed.data.phaseId,
    projectId: parsed.data.projectId,
    title: parsed.data.title,
    plannedStart: parsed.data.plannedStart,
    deadline: parsed.data.deadline,
    createdBy: user.id,
  });
  if (error) return { error };

  revalidatePath(`/projects/${projectId}/tasks/${parentTaskId}`);
  return { error: null };
}

/** Xoá chính task đang xem — điều hướng ra khỏi trang này vì task không còn tồn tại nữa. */
export async function deleteTaskAction(taskId: string, projectId: string) {
  const supabase = await createClient();
  await deleteTask(supabase, taskId);
  revalidatePath(`/projects/${projectId}`);
  revalidatePath("/my-tasks");
  redirect(`/projects/${projectId}`);
}

/** Xoá 1 task con — ở lại trang chi tiết task cha (khác deleteTaskAction, không redirect). */
export async function deleteSubtaskAction(
  subtaskId: string,
  parentTaskId: string,
  projectId: string,
) {
  const supabase = await createClient();
  await deleteTask(supabase, subtaskId);
  revalidatePath(`/projects/${projectId}/tasks/${parentTaskId}`);
  revalidatePath("/my-tasks");
}

export async function addCommentAction(
  taskId: string,
  projectId: string,
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Phiên đăng nhập đã hết hạn, vui lòng tải lại trang." };

  const parsed = createCommentSchema.safeParse({
    taskId,
    content: formData.get("content"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Nội dung không hợp lệ." };
  }

  const { error } = await createComment(supabase, {
    taskId: parsed.data.taskId,
    authorId: user.id,
    content: parsed.data.content,
  });
  if (error) return { error };

  revalidatePath(`/projects/${projectId}/tasks/${taskId}`);
  return { error: null };
}

const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB
const ALLOWED_TYPES = [
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "application/vnd.ms-powerpoint",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  "image/png",
  "image/jpeg",
  "image/webp",
  "text/plain",
];

export async function uploadAttachmentAction(
  taskId: string,
  projectId: string,
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const file = formData.get("file") as File | null;
  if (!file || file.size === 0) return { error: "Vui lòng chọn file." };
  if (file.size > MAX_FILE_SIZE) return { error: "File tối đa 10MB." };
  if (!ALLOWED_TYPES.includes(file.type)) {
    return { error: "Chỉ hỗ trợ PDF, Word, Excel, PowerPoint, ảnh, text." };
  }

  const supabase = await createClient();

  // Upload lên Storage: path = {projectId}/{taskId}/{uuid}-{filename}
  const uuid = crypto.randomUUID();
  const safeName = file.name.replace(/[^a-zA-Z0-9À-ỹ.\s-]/g, "").trim() || "file";
  const storagePath = `${projectId}/${taskId}/${uuid}-${safeName}`;

  const arrayBuffer = await file.arrayBuffer();
  const { error: uploadError } = await supabase.storage
    .from("attachments")
    .upload(storagePath, arrayBuffer, {
      contentType: file.type,
      upsert: false,
    });
  if (uploadError) return { error: `Lỗi upload: ${uploadError.message}` };

  // Tạo record trong bảng attachments
  const { error } = await createAttachment(supabase, {
    taskId,
    projectId,
    storagePath,
    fileName: file.name,
    fileSize: file.size,
    mimeType: file.type,
  });
  if (error) return { error };

  revalidatePath(`/projects/${projectId}/tasks/${taskId}`);
  return { error: null };
}

export async function deleteAttachmentAction(
  attachmentId: string,
  taskId: string,
  projectId: string,
) {
  const supabase = await createClient();
  await deleteAttachment(supabase, attachmentId);
  revalidatePath(`/projects/${projectId}/tasks/${taskId}`);
}
