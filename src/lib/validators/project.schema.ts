import { z } from "zod";

export const createProjectSchema = z.object({
  name: z.string().trim().min(3, "Tên dự án cần ít nhất 3 ký tự"),
  partnerName: z.string().trim().min(1, "Vui lòng nhập tên đối tác"),
  plannedStart: z.string().min(1, "Vui lòng nhập ngày bắt đầu"),
  plannedEnd: z.string().min(1, "Vui lòng nhập ngày kết thúc"),
  projectTemplateId: z.string().uuid().optional().or(z.literal("")),
});

export type CreateProjectInput = z.infer<typeof createProjectSchema>;

export const addProjectMemberSchema = z.object({
  email: z.string().trim().email("Email không hợp lệ"),
});

/** Khi chọn từ gợi ý autocomplete (tìm theo tên) — bỏ qua bước tra email. */
export const addProjectMemberByIdSchema = z.object({
  userId: z.string().uuid(),
});

export const searchMembersQuerySchema = z.string().trim().min(1).max(100);
