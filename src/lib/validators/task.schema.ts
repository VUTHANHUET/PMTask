import { z } from "zod";
import { TASK_STATUSES } from "@/lib/constants/task-status";
import { TASK_PRIORITIES } from "@/lib/constants/task-priority";

export const updateTaskStatusSchema = z.object({
  taskId: z.string().uuid(),
  status: z.enum(TASK_STATUSES),
});

export type UpdateTaskStatusInput = z.infer<typeof updateTaskStatusSchema>;

export const createTaskSchema = z.object({
  phaseId: z.string().uuid(),
  projectId: z.string().uuid(),
  title: z.string().trim().min(3, "Tên task cần ít nhất 3 ký tự"),
  department: z.string().trim().optional().or(z.literal("")),
  assigneeId: z.string().uuid().optional().or(z.literal("")),
  plannedStart: z.string().min(1, "Bắt đầu dự kiến là bắt buộc"),
  deadline: z.string().min(1, "Hạn hoàn thành là bắt buộc"),
});

export type CreateTaskInput = z.infer<typeof createTaskSchema>;

export const upsertTaskContactSchema = z.object({
  contactId: z.string().uuid().optional().or(z.literal("")),
  taskId: z.string().uuid(),
  contactName: z.string().trim().max(200).optional().or(z.literal("")),
  organization: z.string().trim().max(200).optional().or(z.literal("")),
  contactInfo: z.string().trim().max(200).optional().or(z.literal("")),
  sortOrder: z.coerce.number().int().min(0).max(2).default(0),
});

export type UpsertTaskContactInput = z.infer<typeof upsertTaskContactSchema>;

export const deleteTaskContactSchema = z.object({
  contactId: z.string().uuid(),
});

export type DeleteTaskContactInput = z.infer<typeof deleteTaskContactSchema>;

/** planned_start/deadline dùng để vẽ Gantt (xem components/tasks/gantt-chart.tsx). */
export const updateTaskScheduleSchema = z.object({
  taskId: z.string().uuid(),
  plannedStart: z.string().optional().or(z.literal("")),
  deadline: z.string().optional().or(z.literal("")),
});

export type UpdateTaskScheduleInput = z.infer<typeof updateTaskScheduleSchema>;

export const createSubtaskSchema = z.object({
  parentTaskId: z.string().uuid(),
  phaseId: z.string().uuid(),
  projectId: z.string().uuid(),
  title: z.string().trim().min(3, "Tên task con cần ít nhất 3 ký tự"),
  plannedStart: z.string().min(1, "Bắt đầu dự kiến là bắt buộc"),
  deadline: z.string().min(1, "Hạn hoàn thành là bắt buộc"),
});

export type CreateSubtaskInput = z.infer<typeof createSubtaskSchema>;

export const updateTaskPrioritySchema = z.object({
  taskId: z.string().uuid(),
  priority: z.enum(TASK_PRIORITIES),
});

export type UpdateTaskPriorityInput = z.infer<typeof updateTaskPrioritySchema>;

export const addTaskDependencySchema = z.object({
  taskId: z.string().uuid(),
  dependsOnTaskId: z.string().uuid(),
});

export type AddTaskDependencyInput = z.infer<typeof addTaskDependencySchema>;
