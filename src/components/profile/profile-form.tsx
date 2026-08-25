"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui";
import type { ProfileActionState } from "@/app/(dashboard)/profile/actions";

const initialState: ProfileActionState = { error: null, success: false };

interface ProfileFormProps {
  fullName: string | null;
  email: string;
  department: string | null;
  phone: string | null;
  role: string;
  updateAction: (
    prevState: ProfileActionState,
    formData: FormData,
  ) => Promise<ProfileActionState>;
}

const ROLE_LABEL: Record<string, string> = {
  admin: "Quản trị viên",
  pm: "Quản lý dự án (PM)",
  member: "Thành viên",
};

export function ProfileForm({
  fullName,
  email,
  department,
  phone,
  role,
  updateAction,
}: ProfileFormProps) {
  const [state, formAction, pending] = useActionState(updateAction, initialState);

  return (
    <form action={formAction} className="flex flex-col gap-5">
      {/* Email — chỉ đọc */}
      <label className="flex flex-col gap-1.5 text-sm text-gray-1">
        Email
        <input
          type="email"
          value={email}
          readOnly
          className="rounded-lg border border-gray-3 bg-surface px-3 py-2 text-ink cursor-not-allowed"
        />
      </label>

      {/* Vai trò — chỉ đọc */}
      <label className="flex flex-col gap-1.5 text-sm text-gray-1">
        Vai trò
        <input
          type="text"
          value={ROLE_LABEL[role] ?? role}
          readOnly
          className="rounded-lg border border-gray-3 bg-surface px-3 py-2 text-ink cursor-not-allowed"
        />
      </label>

      {/* Họ tên */}
      <label className="flex flex-col gap-1.5 text-sm text-gray-1">
        Họ tên <span className="text-viettel-red">*</span>
        <input
          type="text"
          name="fullName"
          defaultValue={fullName ?? ""}
          required
          className="rounded-lg border border-gray-3 px-3 py-2 text-ink outline-none focus:border-viettel-red"
          placeholder="Nhập họ tên"
        />
      </label>

      {/* Phòng ban */}
      <label className="flex flex-col gap-1.5 text-sm text-gray-1">
        Phòng ban
        <input
          type="text"
          name="department"
          defaultValue={department ?? ""}
          className="rounded-lg border border-gray-3 px-3 py-2 text-ink outline-none focus:border-viettel-red"
          placeholder="Vd: Phòng CNTT"
        />
      </label>

      {/* Số điện thoại */}
      <label className="flex flex-col gap-1.5 text-sm text-gray-1">
        Số điện thoại
        <input
          type="tel"
          name="phone"
          defaultValue={phone ?? ""}
          className="rounded-lg border border-gray-3 px-3 py-2 text-ink outline-none focus:border-viettel-red"
          placeholder="Vd: 0987654321"
        />
      </label>

      {state.error && (
        <p className="text-sm text-viettel-red-dark">{state.error}</p>
      )}
      {state.success && (
        <p className="text-sm text-emerald-600">Cập nhật thành công!</p>
      )}

      <Button type="submit" disabled={pending} className="self-start">
        {pending ? "Đang lưu..." : "Lưu thông tin"}
      </Button>
    </form>
  );
}
