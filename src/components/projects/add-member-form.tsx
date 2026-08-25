"use client";

import { useActionState, useRef, useState } from "react";
import { Button } from "@/components/ui";
import type { ActionState } from "@/app/(dashboard)/projects/[projectId]/actions";
import type { AddableUser } from "@/lib/data/projects";

const initialState: ActionState = { error: null };

interface AddMemberFormProps {
  action: (prevState: ActionState, formData: FormData) => Promise<ActionState>;
  onSearch: (query: string) => Promise<AddableUser[]>;
}

/** Ô nhập tìm theo tên (hoặc email) với gợi ý autocomplete — chọn gợi ý gửi kèm userId, gõ email thường vẫn hoạt động như trước. */
export function AddMemberForm({ action, onSearch }: AddMemberFormProps) {
  const [state, formAction, pending] = useActionState(action, initialState);
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState("");
  const [suggestions, setSuggestions] = useState<AddableUser[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  function handleChange(value: string) {
    setQuery(value);
    setSelectedId("");

    if (debounceRef.current) clearTimeout(debounceRef.current);

    if (!value.trim()) {
      setSuggestions([]);
      setShowSuggestions(false);
      return;
    }

    debounceRef.current = setTimeout(async () => {
      const results = await onSearch(value);
      setSuggestions(results);
      setShowSuggestions(true);
    }, 300);
  }

  function handleSelect(user: AddableUser) {
    setQuery(user.fullName ?? "");
    setSelectedId(user.id);
    setSuggestions([]);
    setShowSuggestions(false);
  }

  return (
    <form
      action={formAction}
      onSubmit={() => {
        setSuggestions([]);
        setShowSuggestions(false);
      }}
      className="flex flex-col gap-1"
    >
      <div className="flex items-end gap-2">
        <label className="relative flex flex-1 flex-col gap-1 text-xs text-gray-1">
          Thêm thành viên (tìm theo tên hoặc email đã đăng ký)
          <input
            type="text"
            name="query"
            required
            autoComplete="off"
            value={query}
            onChange={(e) => handleChange(e.target.value)}
            onFocus={() => suggestions.length > 0 && setShowSuggestions(true)}
            onBlur={() => setTimeout(() => setShowSuggestions(false), 150)}
            placeholder="Nhập tên hoặc ten@viettel.com.vn"
            className="rounded-md border border-gray-3 px-3 py-1.5 text-sm outline-none focus:border-viettel-red"
          />
          {showSuggestions && suggestions.length > 0 && (
            <ul className="absolute left-0 top-full z-20 mt-1 w-full rounded-md border border-gray-3 bg-white py-1 text-sm shadow-lg">
              {suggestions.map((u) => (
                <li key={u.id}>
                  <button
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => handleSelect(u)}
                    className="flex w-full flex-col px-3 py-1.5 text-left hover:bg-surface"
                  >
                    <span className="text-ink">{u.fullName ?? "(chưa đặt tên)"}</span>
                    {u.department && (
                      <span className="text-xs text-gray-2">{u.department}</span>
                    )}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </label>
        <input type="hidden" name="userId" value={selectedId} />
        <Button type="submit" variant="secondary" disabled={pending}>
          {pending ? "Đang thêm..." : "Thêm"}
        </Button>
      </div>
      {state.error && <p className="text-xs text-viettel-red-dark">{state.error}</p>}
    </form>
  );
}
