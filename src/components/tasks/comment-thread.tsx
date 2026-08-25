"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui";
import type { CommentRow } from "@/lib/data/comments";

interface ActionState {
  error: string | null;
}

const initialState: ActionState = { error: null };

interface CommentThreadProps {
  comments: CommentRow[];
  action: (prevState: ActionState, formData: FormData) => Promise<ActionState>;
}

export function CommentThread({ comments, action }: CommentThreadProps) {
  const [state, formAction, pending] = useActionState(action, initialState);

  return (
    <div className="flex flex-col gap-4">
      {comments.length === 0 ? (
        <p className="text-sm text-gray-2">Chưa có bình luận nào.</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {comments.map((c) => (
            <li key={c.id} className="rounded-md bg-surface p-3">
              <div className="mb-1 flex items-center justify-between text-xs text-gray-2">
                <span className="font-medium text-ink">{c.authorName ?? "Ẩn danh"}</span>
                <span>{new Date(c.createdAt).toLocaleString("vi-VN")}</span>
              </div>
              <p className="whitespace-pre-wrap text-sm text-ink">{c.content}</p>
            </li>
          ))}
        </ul>
      )}

      {/* key theo số lượng comment để form tự reset (mount lại) sau khi gửi thành công */}
      <form key={comments.length} action={formAction} className="flex flex-col gap-2">
        <textarea
          name="content"
          required
          rows={3}
          placeholder="Cập nhật tiến độ, vướng mắc..."
          className="rounded-md border border-gray-3 px-3 py-2 text-sm outline-none focus:border-viettel-red"
        />
        {state.error && <p className="text-xs text-viettel-red-dark">{state.error}</p>}
        <Button type="submit" disabled={pending} className="self-start">
          {pending ? "Đang gửi..." : "Gửi bình luận"}
        </Button>
      </form>
    </div>
  );
}
