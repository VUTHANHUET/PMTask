"use client";

import { useActionState, useTransition } from "react";
import { Button } from "@/components/ui";
import type { SettingsActionState } from "@/app/(dashboard)/settings/actions";
import type { SettingKey } from "@/lib/data/settings";

const initialState: SettingsActionState = { error: null, success: false };

interface AiKeyFormProps {
  settingKey: SettingKey;
  label: string;
  currentValue: string | null;
  saveAction: (
    key: SettingKey,
    prevState: SettingsActionState,
    formData: FormData,
  ) => Promise<SettingsActionState>;
  deleteAction: (key: SettingKey) => Promise<void>;
}

function maskKey(value: string): string {
  if (value.length <= 8) return "••••••••";
  return "••••••••" + value.slice(-4);
}

export function AiKeyForm({
  settingKey,
  label,
  currentValue,
  saveAction,
  deleteAction,
}: AiKeyFormProps) {
  const bound = saveAction.bind(null, settingKey);
  const [state, formAction, pending] = useActionState(bound, initialState);
  const [deleting, startTransition] = useTransition();

  return (
    <div className="rounded-lg border border-gray-3 p-4">
      <h3 className="mb-3 text-sm font-semibold text-ink">{label}</h3>

      {currentValue ? (
        <div className="flex items-center justify-between gap-3">
          <div>
            <span className="rounded bg-emerald-100 px-2 py-0.5 text-xs font-medium text-emerald-700">
              Đã cấu hình
            </span>
            <span className="ml-2 font-mono text-sm text-gray-1">
              {maskKey(currentValue)}
            </span>
          </div>
          <button
            type="button"
            disabled={deleting}
            className="text-xs text-viettel-red hover:underline"
            onClick={() => {
              if (window.confirm(`Xoá API key ${label}?`)) {
                startTransition(() => {
                  void deleteAction(settingKey);
                });
              }
            }}
          >
            {deleting ? "Đang xoá..." : "Xoá key"}
          </button>
        </div>
      ) : (
        <form action={formAction} className="flex flex-col gap-3">
          <input
            type="password"
            name="value"
            required
            placeholder="Nhập API key..."
            className="rounded-md border border-gray-3 px-3 py-2 text-sm outline-none focus:border-viettel-red"
          />
          {state.error && (
            <p className="text-xs text-viettel-red-dark">{state.error}</p>
          )}
          {state.success && (
            <p className="text-xs text-emerald-600">Đã lưu thành công!</p>
          )}
          <Button type="submit" disabled={pending} className="self-start">
            {pending ? "Đang lưu..." : "Lưu API key"}
          </Button>
        </form>
      )}
    </div>
  );
}
