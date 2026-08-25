import { redirect } from "next/navigation";
import Link from "next/link";
import {
  LayoutDashboard,
  FolderKanban,
  CheckCircle2,
  Users,
  AlertTriangle,
  Clock,
  Building2,
  UserX,
  UserCheck,
} from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getDashboardStats, type AssigneeWorkloadStat } from "@/lib/data/dashboard";
import { Card, SectionHeader } from "@/components/ui";
import { UserAvatar } from "@/components/ui/user-avatar";
import { TASK_STATUS_LABELS, type TaskStatus } from "@/lib/constants/task-status";
import { ProgressBar } from "@/components/projects/progress-bar";
import { cn } from "@/lib/utils/cn";

/* ---------- Stat card ---------- */
function StatCard({
  icon: Icon,
  label,
  value,
  accent,
}: {
  icon: typeof FolderKanban;
  label: string;
  value: number;
  accent: string;
}) {
  return (
    <div className="flex items-center gap-4 rounded-xl border border-gray-3 bg-white p-5 shadow-2xs">
      <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-lg ${accent}`}>
        <Icon className="h-5 w-5" />
      </div>
      <div>
        <p className="text-2xl font-bold text-ink">{value}</p>
        <p className="text-xs text-gray-1">{label}</p>
      </div>
    </div>
  );
}

/* ---------- Status bar chart ---------- */
const STATUS_COLORS: Record<TaskStatus, string> = {
  not_started: "bg-slate-400",
  in_progress: "bg-sky-500",
  pending_approval: "bg-orange-500",
  completed: "bg-emerald-500",
  overdue: "bg-viettel-red",
};

const STATUS_DOT_COLORS: Record<TaskStatus, string> = {
  not_started: "bg-slate-400",
  in_progress: "bg-sky-500",
  pending_approval: "bg-orange-500",
  completed: "bg-emerald-500",
  overdue: "bg-viettel-red",
};

function StatusBarChart({ tasksByStatus, total }: { tasksByStatus: Record<TaskStatus, number>; total: number }) {
  const statuses: TaskStatus[] = ["completed", "in_progress", "not_started", "pending_approval", "overdue"];

  return (
    <div className="flex flex-col gap-3">
      {/* Stacked horizontal bar */}
      {total > 0 && (
        <div className="flex h-6 w-full overflow-hidden rounded-full">
          {statuses.map((s) => {
            const pct = (tasksByStatus[s] / total) * 100;
            if (pct === 0) return null;
            return (
              <div
                key={s}
                className={`${STATUS_COLORS[s]} transition-all`}
                style={{ width: `${pct}%` }}
                title={`${TASK_STATUS_LABELS[s]}: ${tasksByStatus[s]} (${pct.toFixed(0)}%)`}
              />
            );
          })}
        </div>
      )}

      {/* Legend */}
      <div className="flex flex-wrap gap-x-4 gap-y-1">
        {statuses.map((s) => (
          <div key={s} className="flex items-center gap-1.5 text-xs text-gray-1">
            <span className={`inline-block h-2.5 w-2.5 rounded-full ${STATUS_DOT_COLORS[s]}`} />
            {TASK_STATUS_LABELS[s]}:
            <span className="font-semibold text-ink">{tasksByStatus[s]}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ---------- Dept breakdown ---------- */
function DepartmentChart({ departments }: { departments: { department: string; count: number }[] }) {
  const max = departments[0]?.count ?? 1;

  return (
    <div className="flex flex-col gap-2.5">
      {departments.slice(0, 8).map((d) => (
        <div key={d.department} className="flex items-center gap-3 text-sm">
          <span className="w-28 shrink-0 truncate text-xs font-medium text-gray-1" title={d.department}>
            {d.department}
          </span>
          <div className="h-3.5 flex-1 overflow-hidden rounded-full bg-gray-3/40">
            <div
              className="h-full rounded-full bg-viettel-red/80 transition-all"
              style={{ width: `${(d.count / max) * 100}%` }}
            />
          </div>
          <span className="w-8 shrink-0 text-right text-xs font-bold text-ink">{d.count}</span>
        </div>
      ))}
    </div>
  );
}

/* ---------- Assignee / Owner breakdown ---------- */
function AssigneeChart({ assignees }: { assignees: AssigneeWorkloadStat[] }) {
  const max = Math.max(...assignees.map((a) => a.total), 1);

  return (
    <div className="flex flex-col gap-2.5">
      {assignees.slice(0, 8).map((a, idx) => (
        <div key={a.id ?? `unassigned-${idx}`} className="flex items-center gap-3 text-sm">
          <div className="flex w-36 shrink-0 items-center gap-2">
            {a.isUnassigned ? (
              <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-amber-100 text-amber-700">
                <UserX className="h-3.5 w-3.5" />
              </div>
            ) : (
              <UserAvatar name={a.name} avatarUrl={a.avatarUrl} size="xs" className="ring-1 ring-gray-3" />
            )}
            <span
              className={cn(
                "truncate text-xs",
                a.isUnassigned ? "font-bold text-amber-800" : "font-medium text-ink",
              )}
              title={a.name}
            >
              {a.name}
            </span>
          </div>

          <div className="h-3.5 flex-1 overflow-hidden rounded-full bg-gray-3/40">
            <div
              className={cn(
                "h-full rounded-full transition-all",
                a.isUnassigned
                  ? "bg-amber-500/85"
                  : "bg-gradient-to-r from-viettel-red via-rose-500 to-red-600",
              )}
              style={{ width: `${(a.total / max) * 100}%` }}
            />
          </div>

          <div className="flex shrink-0 items-center gap-1 text-right">
            <span className="w-6 text-xs font-bold text-ink">{a.total}</span>
            {a.overdue > 0 && (
              <span className="rounded bg-red-100 px-1 py-0.5 text-[10px] font-bold text-viettel-red" title="Quá hạn">
                {a.overdue} trễ
              </span>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}

/* ---------- Page ---------- */
export default async function DashboardPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const stats = await getDashboardStats(supabase);

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-6">
      <SectionHeader icon={LayoutDashboard} title="Tổng quan" subtitle="Thống kê dự án & tiến độ thời gian thực" />

      {/* KPI cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard icon={FolderKanban} label="Dự án" value={stats.totalProjects} accent="bg-sky-100 text-sky-700" />
        <StatCard icon={CheckCircle2} label="Tổng đầu việc" value={stats.totalTasks} accent="bg-emerald-100 text-emerald-700" />
        <StatCard
          icon={UserX}
          label="Đầu việc chưa gán"
          value={stats.unassignedTasksCount}
          accent="bg-amber-100 text-amber-800 font-bold"
        />
        <StatCard icon={AlertTriangle} label="Quá hạn" value={stats.tasksByStatus.overdue} accent="bg-viettel-red/10 text-viettel-red" />
      </div>

      {/* 3 cards: Trạng thái, Người phụ trách & Chưa gán, Phòng ban */}
      <div className="grid gap-6 lg:grid-cols-3">
        <Card>
          <h3 className="mb-4 font-semibold text-ink">Phân bố trạng thái</h3>
          <StatusBarChart tasksByStatus={stats.tasksByStatus} total={stats.totalTasks} />
        </Card>

        <Card>
          <div className="mb-4 flex items-center justify-between">
            <h3 className="font-semibold text-ink">Đầu việc theo Owner</h3>
            {stats.unassignedTasksCount > 0 && (
              <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                {stats.unassignedTasksCount} chưa gán
              </span>
            )}
          </div>
          {stats.tasksByAssignee.length === 0 ? (
            <p className="text-sm text-gray-2">Chưa có dữ liệu.</p>
          ) : (
            <AssigneeChart assignees={stats.tasksByAssignee} />
          )}
        </Card>

        <Card>
          <h3 className="mb-4 font-semibold text-ink">Đầu việc theo phòng ban</h3>
          {stats.tasksByDepartment.length === 0 ? (
            <p className="text-sm text-gray-2">Chưa có dữ liệu.</p>
          ) : (
            <DepartmentChart departments={stats.tasksByDepartment} />
          )}
        </Card>
      </div>

      {/* Tiến độ từng dự án */}
      <Card>
        <h3 className="mb-4 font-semibold text-ink">Tiến độ dự án</h3>
        {stats.projectProgress.length === 0 ? (
          <p className="text-sm text-gray-2">Chưa có dự án.</p>
        ) : (
          <div className="flex flex-col gap-4">
            {stats.projectProgress.map((p) => (
              <Link
                key={p.id}
                href={`/projects/${p.id}`}
                className="group flex flex-col gap-1.5 rounded-lg border border-gray-3 p-4 transition-shadow hover:shadow-md"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <span className="font-medium text-ink group-hover:text-viettel-red">{p.name}</span>
                    {p.code && (
                      <span className="ml-2 text-xs text-gray-2">{p.code}</span>
                    )}
                  </div>
                  <span className="shrink-0 text-sm font-semibold text-ink">{p.percent}%</span>
                </div>
                <ProgressBar percent={p.percent} />
                <div className="flex gap-3 text-xs text-gray-2">
                  <span>{p.completed}/{p.total} hoàn thành</span>
                  {p.overdue > 0 && (
                    <span className="text-viettel-red font-medium">{p.overdue} quá hạn</span>
                  )}
                </div>
              </Link>
            ))}
          </div>
        )}
      </Card>

      {/* Task quá hạn + sắp trễ */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <h3 className="mb-3 flex items-center gap-2 font-semibold text-viettel-red">
            <AlertTriangle className="h-4 w-4" />
            Task quá hạn
          </h3>
          {stats.overdueTasks.length === 0 ? (
            <p className="text-sm text-gray-2">Không có task quá hạn 🎉</p>
          ) : (
            <ul className="flex flex-col gap-2">
              {stats.overdueTasks.map((t) => (
                <li key={t.id}>
                  <Link
                    href={`/projects/${t.projectId}/tasks/${t.id}`}
                    className="flex flex-col rounded-md border-l-2 border-l-viettel-red bg-viettel-red/5 p-2.5 text-sm hover:bg-viettel-red/10"
                  >
                    <span className="font-medium text-ink">{t.title}</span>
                    <span className="text-xs text-gray-2">
                      {t.projectName}
                      {t.assigneeName && ` · ${t.assigneeName}`}
                      {t.deadline && ` · Hạn: ${new Date(t.deadline).toLocaleDateString("vi-VN")}`}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card>
          <h3 className="mb-3 flex items-center gap-2 font-semibold text-orange-600">
            <Clock className="h-4 w-4" />
            Sắp đến hạn (3 ngày tới)
          </h3>
          {stats.upcomingDeadlines.length === 0 ? (
            <p className="text-sm text-gray-2">Không có task sắp đến hạn.</p>
          ) : (
            <ul className="flex flex-col gap-2">
              {stats.upcomingDeadlines.map((t) => (
                <li key={t.id} className="flex flex-col rounded-md border-l-2 border-l-orange-400 bg-orange-50 p-2.5 text-sm">
                  <span className="font-medium text-ink">{t.title}</span>
                  <span className="text-xs text-gray-2">
                    {t.projectName}
                    {t.assigneeName && ` · ${t.assigneeName}`}
                    {t.deadline && ` · Hạn: ${new Date(t.deadline).toLocaleDateString("vi-VN")}`}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}
