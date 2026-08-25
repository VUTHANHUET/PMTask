import type { Department } from "@/lib/constants/departments";
import type { Role } from "@/lib/constants/roles";
import type { TaskStatus } from "@/lib/constants/task-status";

/**
 * Type nghiệp vụ mở rộng — chỉ chứa shape dữ liệu, KHÔNG chứa logic.
 * Sau khi chạy `npm run gen:types`, đối chiếu lại các trường bên dưới với
 * `src/types/database.types.ts` (tự sinh, không sửa tay).
 */

export interface Profile {
  id: string;
  fullName: string | null;
  email: string;
  role: Role;
  department: Department | null;
  isActive: boolean;
}

export type ProjectStatus = "planning" | "in_progress" | "completed" | "on_hold";

export interface Project {
  id: string;
  orgId: string;
  code: string | null;
  name: string;
  partnerName: string | null;
  pmId: string;
  status: ProjectStatus;
  plannedStart: string | null;
  plannedEnd: string | null;
}

export interface Phase {
  id: string;
  projectId: string;
  templateId: string | null;
  name: string;
  orderIndex: number;
  status: TaskStatus;
  plannedStart: string | null;
  plannedEnd: string | null;
  actualStart: string | null;
  actualEnd: string | null;
}

export type TaskPriority = "low" | "medium" | "high";

export interface Task {
  id: string;
  phaseId: string;
  projectId: string;
  parentTaskId: string | null;
  title: string;
  description: string | null;
  assigneeId: string | null;
  approverId: string | null;
  department: Department | null;
  status: TaskStatus;
  priority: TaskPriority;
  deadline: string | null;
  refTicket: string | null;
  note: string | null;
  contactName: string | null;
  contactInfo: string | null;
}

export interface Comment {
  id: string;
  taskId: string;
  authorId: string;
  authorName: string | null;
  content: string;
  createdAt: string;
}
