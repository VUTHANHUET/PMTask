import { Users, ShieldAlert, Shield, UserCheck } from "lucide-react";
import { Card, SectionHeader } from "@/components/ui";
import { UserAvatar } from "@/components/ui/user-avatar";
import { UserRoleSelect } from "./user-role-select";
import type { UserProfileRow } from "@/lib/data/users";

interface UserManagementCardProps {
  users: UserProfileRow[];
  currentUserId: string;
  isAdminCaller: boolean;
}

export function UserManagementCard({
  users,
  currentUserId,
  isAdminCaller,
}: UserManagementCardProps) {
  const totalUsers = users.length;
  const adminCount = users.filter((u) => u.role === "admin").length;
  const pmCount = users.filter((u) => u.role === "pm").length;
  const memberCount = users.filter((u) => u.role === "member").length;

  return (
    <Card>
      <SectionHeader
        icon={Users}
        title="Quản lý người dùng & Phân quyền"
        subtitle={
          isAdminCaller
            ? "Quản trị viên có quyền nâng cấp thành viên (Member) thành Quản lý dự án (PM) hoặc ngược lại"
            : "Danh sách người dùng và vai trò trong hệ thống"
        }
      />

      {/* Metric counters */}
      <div className="mb-5 grid grid-cols-4 gap-3">
        <div className="rounded-lg bg-gray-50 p-3 border border-gray-200">
          <p className="text-xs text-gray-500 font-medium">Tổng người dùng</p>
          <p className="mt-1 text-lg font-bold text-ink">{totalUsers}</p>
        </div>
        <div className="rounded-lg bg-red-50 p-3 border border-red-200">
          <p className="text-xs text-viettel-red-dark font-medium">Quản trị viên</p>
          <p className="mt-1 text-lg font-bold text-viettel-red">{adminCount}</p>
        </div>
        <div className="rounded-lg bg-indigo-50 p-3 border border-indigo-200">
          <p className="text-xs text-indigo-700 font-medium">Quản lý DA (PM)</p>
          <p className="mt-1 text-lg font-bold text-indigo-800">{pmCount}</p>
        </div>
        <div className="rounded-lg bg-gray-100 p-3 border border-gray-300">
          <p className="text-xs text-gray-600 font-medium">Thành viên</p>
          <p className="mt-1 text-lg font-bold text-gray-800">{memberCount}</p>
        </div>
      </div>

      {/* Users table */}
      <div className="overflow-x-auto rounded-lg border border-gray-200">
        <table className="w-full text-left text-sm border-collapse">
          <thead>
            <tr className="border-b border-gray-200 bg-gray-50 text-xs font-semibold text-gray-500">
              <th className="py-2.5 pl-3 pr-2">Người dùng</th>
              <th className="py-2.5 px-3">Phòng ban</th>
              <th className="py-2.5 px-3">Vai trò hệ thống</th>
              <th className="py-2.5 pr-3 text-right">Ngày tham gia</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 bg-white">
            {users.map((u) => {
              const isSelf = u.id === currentUserId;

              return (
                <tr key={u.id} className="hover:bg-gray-50/70 transition-colors">
                  <td className="py-3 pl-3 pr-2">
                    <div className="flex items-center gap-3">
                      <UserAvatar
                        name={u.fullName}
                        avatarUrl={u.avatarUrl}
                        size="md"
                        className="h-8 w-8 text-xs font-bold"
                      />
                      <div className="min-w-0">
                        <p className="font-semibold text-ink flex items-center gap-1.5">
                          {u.fullName || "(Chưa đặt tên)"}
                          {isSelf && (
                            <span className="rounded bg-gray-200 px-1.5 py-0.2 text-[10px] font-medium text-gray-700">
                              Bạn
                            </span>
                          )}
                        </p>
                        <p className="text-xs text-gray-400">{u.email || "—"}</p>
                      </div>
                    </div>
                  </td>

                  <td className="py-3 px-3 text-xs text-gray-600 font-medium">
                    {u.department || "—"}
                  </td>

                  <td className="py-3 px-3">
                    <UserRoleSelect
                      userId={u.id}
                      currentRole={u.role}
                      isAdminCaller={isAdminCaller}
                      isSelf={isSelf}
                    />
                  </td>

                  <td className="py-3 pr-3 text-right text-xs text-gray-400">
                    {u.createdAt
                      ? new Date(u.createdAt).toLocaleDateString("vi-VN")
                      : "—"}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
