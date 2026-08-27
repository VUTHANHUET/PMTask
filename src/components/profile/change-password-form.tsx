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
        Mật khẩu hiện tại <span className="text-viettel-red">*</span>
        <input
          type="password"
          name="currentPassword"
          required
          className="rounded-lg border border-gray-3 px-3 py-2 text-ink outline-none focus:border-viettel-red"
          placeholder="Nhập mật khẩu hiện tại"
        />
      </label>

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
        Xác nhận mật khẩu mới <span className="text-viettel-red">*</span>
        <input
          type="password"
          name="confirmPassword"
          required
          minLength={6}
          className="rounded-lg border border-gray-3 px-3 py-2 text-ink outline-none focus:border-viettel-red"
          placeholder="Nhập lại mật khẩu mới"
        />
      </label>

      <p className="text-xs text-gray-2">
        🛡️ <span className="font-medium">Chính sách bảo mật:</span> Bắt buộc nhập đúng mật khẩu hiện tại. Nếu nhập sai 5 lần liên tiếp, bạn sẽ bị khóa đổi mật khẩu trong vòng 5 phút.
      </p>

      {state.error && (
        <div className="rounded-md bg-red-50 p-3 border border-red-200">
          <p className="text-sm font-medium text-viettel-red-dark">{state.error}</p>
        </div>
      )}
      {state.success && (
        <div className="rounded-md bg-emerald-50 p-3 border border-emerald-200">
          <p className="text-sm font-medium text-emerald-700">Đổi mật khẩu thành công!</p>
        </div>
      )}

      <Button type="submit" disabled={pending} className="self-start">
        {pending ? "Đang xử lý..." : "Đổi mật khẩu"}
      </Button>
    </form>
  );
}
