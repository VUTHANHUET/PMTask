import { z } from "zod";

export const createCommentSchema = z.object({
  taskId: z.string().uuid(),
  content: z.string().trim().min(1, "Nội dung bình luận không được để trống").max(2000),
});

export type CreateCommentInput = z.infer<typeof createCommentSchema>;
