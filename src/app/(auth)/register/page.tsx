"use client";

import { type FormEvent, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { Button, Card } from "@/components/ui";

export default function RegisterPage() {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError(null);

    const supabase = createClient();
    const { error: signUpError } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { full_name: fullName } },
    });

    setLoading(false);
    if (signUpError) {
      setError(signUpError.message);
      return;
    }

    setSubmitted(true);
  }

  if (submitted) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-surface px-4">
        <Card className="w-full max-w-sm text-center">
          <h1 className="mb-2 text-xl font-bold text-viettel-red">
            Kiểm tra email của bạn
          </h1>
          <p className="text-sm text-gray-1">
            PMTask đã gửi link xác nhận tới <strong>{email}</strong>. Xác
            nhận xong bạn có thể đăng nhập.
          </p>
          <Link
            href="/login"
            className="mt-4 inline-block text-sm font-medium text-viettel-red hover:underline"
          >
            Quay lại đăng nhập
          </Link>
        </Card>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-surface px-4">
      <Card className="w-full max-w-sm">
        <h1 className="mb-1 text-center text-2xl font-extrabold text-viettel-red">
          Tạo tài khoản
        </h1>
        <p className="mb-6 text-center text-sm text-gray-2">
          Đăng ký để tham gia quản lý dự án trên PMTask
        </p>
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <label className="flex flex-col gap-1 text-sm text-ink">
            Họ và tên
            <input
              type="text"
              required
              value={fullName}
              onChange={(event) => setFullName(event.target.value)}
              className="rounded-md border border-gray-3 px-3 py-2 text-sm outline-none focus:border-viettel-red"
            />
          </label>
          <label className="flex flex-col gap-1 text-sm text-ink">
            Email
            <input
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className="rounded-md border border-gray-3 px-3 py-2 text-sm outline-none focus:border-viettel-red"
            />
          </label>
          <label className="flex flex-col gap-1 text-sm text-ink">
            Mật khẩu
            <input
              type="password"
              required
              minLength={6}
              autoComplete="new-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className="rounded-md border border-gray-3 px-3 py-2 text-sm outline-none focus:border-viettel-red"
            />
          </label>
          {error && <p className="text-sm text-viettel-red-dark">{error}</p>}
          <Button type="submit" disabled={loading}>
            {loading ? "Đang tạo tài khoản..." : "Đăng ký"}
          </Button>
        </form>
        <p className="mt-4 text-center text-sm text-gray-2">
          Đã có tài khoản?{" "}
          <Link
            href="/login"
            className="font-medium text-viettel-red hover:underline"
          >
            Đăng nhập
          </Link>
        </p>
      </Card>
    </div>
  );
}
