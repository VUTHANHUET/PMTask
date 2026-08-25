"use client";

import { type FormEvent, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Button, Card } from "@/components/ui";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError(null);

    const supabase = createClient();
    const { error: signInError } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    setLoading(false);
    if (signInError) {
      setError("Email hoặc mật khẩu không đúng.");
      return;
    }

    router.push("/");
    router.refresh();
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-surface px-4">
      <Card className="w-full max-w-sm">
        <h1 className="mb-1 text-center text-2xl font-extrabold text-viettel-red">
          PMTask
        </h1>
        <p className="mb-6 text-center text-sm text-gray-2">
          Đăng nhập để theo dõi tiến độ dự án
        </p>
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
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
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className="rounded-md border border-gray-3 px-3 py-2 text-sm outline-none focus:border-viettel-red"
            />
          </label>
          {error && <p className="text-sm text-viettel-red-dark">{error}</p>}
          <Button type="submit" disabled={loading}>
            {loading ? "Đang đăng nhập..." : "Đăng nhập"}
          </Button>
        </form>
        <p className="mt-4 text-center text-sm text-gray-2">
          Chưa có tài khoản?{" "}
          <Link
            href="/register"
            className="font-medium text-viettel-red hover:underline"
          >
            Đăng ký
          </Link>
        </p>
      </Card>
    </div>
  );
}
