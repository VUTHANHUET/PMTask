"use client";

import { useActionState, useRef } from "react";
import { Button } from "@/components/ui";
import type { ProfileActionState } from "@/app/(dashboard)/profile/actions";

const initialState: ProfileActionState = { error: null, success: false };

interface ChangePasswordFormProps {
  action: (
    prevState: ProfileActionState,
    formData: FormData,
  ) => Promise<ProfileActionState>;
}

export function ChangePasswordForm({ action }: ChangePasswordFormProps) {
  const [state, formAction, pending] = useActionState(action, initialState);
  const formRef = useRef<HTMLFormElement>(null);

  return (
    <form
      ref={formRef}
      action={async (formData) => {
        await formAction(formData);
        if (!state.error) formRef.current?.reset();
      }}
      className="flex flex-col gap-5"
    >
      <label className="flex flex-col gap-1.5 text-sm text-gray-1">
        Mật khẩu mới <span className="text-viettel-red">*</span>
        <input
          type="password"
          name="newPassword"
          required
          minLength={6}
          className="rounded-lg border border-gray-3 px-3 py-2 text-ink outline-none focus:border-viettel-red"
          placeholder="Tối thiểu 6 ký tự"
        />
      </label>

      <label className="flex flex-col gap-1.5 text-sm text-gray-1">
        Xác nhận mật khẩu <span className="text-viettel-red">*</span>
        <input
          type="password"
          name="confirmPassword"
          required
          minLength={6}
          className="rounded-lg border border-gray-3 px-3 py-2 text-ink outline-none focus:border-viettel-red"
          placeholder="Nhập lại mật khẩu"
        />
      </label>

      {state.error && (
        <p className="text-sm text-viettel-red-dark">{state.error}</p>
      )}
      {state.success && (
        <p className="text-sm text-emerald-600">Đổi mật khẩu thành công!</p>
      )}

      <Button type="submit" disabled={pending} className="self-start">
        {pending ? "Đang lưu..." : "Đổi mật khẩu"}
      </Button>
    </form>
  );
}
