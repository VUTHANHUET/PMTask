import type { SupabaseClient } from "@supabase/supabase-js";

export interface CommentRow {
  id: string;
  authorId: string;
  authorName: string | null;
  content: string;
  createdAt: string;
}

/** Tên tác giả lấy qua RPC list_project_teammates (không query trực tiếp bảng profiles). */
export async function listComments(
  supabase: SupabaseClient,
  taskId: string,
  projectId: string,
): Promise<CommentRow[]> {
  const [{ data: comments }, { data: teammates }] = await Promise.all([
    supabase
      .from("comments")
      .select("id, author_id, content, created_at")
      .eq("task_id", taskId)
      .order("created_at", { ascending: true }),
    supabase.rpc("list_project_teammates", { p_project_id: projectId }),
  ]);

  const nameById = new Map<string, string | null>(
    (teammates ?? []).map((t: { id: string; full_name: string | null }) => [
      t.id,
      t.full_name,
    ]),
  );

  return (comments ?? []).map((c) => ({
    id: c.id,
    authorId: c.author_id,
    authorName: nameById.get(c.author_id) ?? null,
    content: c.content,
    createdAt: c.created_at,
  }));
}

export async function createComment(
  supabase: SupabaseClient,
  input: { taskId: string; authorId: string; content: string },
): Promise<{ error: string | null }> {
  const { error } = await supabase.from("comments").insert({
    task_id: input.taskId,
    author_id: input.authorId,
    content: input.content,
  });
  return { error: error?.message ?? null };
}
