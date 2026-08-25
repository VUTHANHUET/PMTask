"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import {
  updateTaskStatus,
  updateTaskPriority,
  addTaskDependency,
  removeTaskDependency,
} from "@/lib/data/tasks";
import {
  updateTaskStatusSchema,
  updateTaskPrioritySchema,
  addTaskDependencySchema,
} from "@/lib/validators/task.schema";
import type { TaskStatus } from "@/lib/constants/task-status";
import type { TaskPriority } from "@/lib/constants/task-priority";

export async function updateMyTaskStatusAction(
  taskId: string,
  projectId: string,
  status: TaskStatus,
) {
  const parsed = updateTaskStatusSchema.safeParse({ taskId, status });
  if (!parsed.success) return;

  const supabase = await createClient();
  await updateTaskStatus(supabase, parsed.data.taskId, parsed.data.status);
  revalidatePath("/my-tasks");
  revalidatePath(`/projects/${projectId}`);
}

export async function updateMyTaskPriorityAction(
  taskId: string,
  projectId: string,
  priority: TaskPriority,
) {
  const parsed = updateTaskPrioritySchema.safeParse({ taskId, priority });
  if (!parsed.success) return;

  const supabase = await createClient();
  await updateTaskPriority(supabase, parsed.data.taskId, parsed.data.priority);
  revalidatePath("/my-tasks");
  revalidatePath(`/projects/${projectId}`);
}

export async function addDependencyAction(
  taskId: string,
  dependsOnTaskId: string,
) {
  const parsed = addTaskDependencySchema.safeParse({ taskId, dependsOnTaskId });
  if (!parsed.success) return;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return;

  await addTaskDependency(
    supabase,
    parsed.data.taskId,
    parsed.data.dependsOnTaskId,
    user.id,
  );
  revalidatePath("/my-tasks");
}

export async function removeDependencyAction(dependencyId: string) {
  const supabase = await createClient();
  await removeTaskDependency(supabase, dependencyId);
  revalidatePath("/my-tasks");
}
