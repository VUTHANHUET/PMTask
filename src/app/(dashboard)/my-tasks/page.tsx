import Link from "next/link";
import { ListTodo } from "lucide-react";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { listMyTasks, listTaskDependencies } from "@/lib/data/tasks";
import { computeEffectiveStatus } from "@/lib/utils/task-status";
import { canManageProject } from "@/lib/auth/permissions";
import { Card, SectionHeader } from "@/components/ui";
import { TaskStatusBadge, TASK_ROW_ACCENT } from "@/components/tasks/task-status-badge";
import { TaskStatusSelect } from "@/components/tasks/task-status-select";
import { TaskPriorityBadge } from "@/components/tasks/task-priority-badge";
import { TaskPrioritySelect } from "@/components/tasks/task-priority-select";
import { MyTasksFilter } from "@/components/tasks/my-tasks-filter";
import { TaskDependencyBadge } from "@/components/tasks/task-dependency-badge";
import type { DependencyInfo, LinkableTask } from "@/components/tasks/task-dependency-badge";
import {
  updateMyTaskStatusAction,
  updateMyTaskPriorityAction,
  addDependencyAction,
  removeDependencyAction,
} from "./actions";
import { cn } from "@/lib/utils/cn";
import type { Role } from "@/lib/constants/roles";
import type { TaskPriority } from "@/lib/constants/task-priority";
import type { TaskStatus } from "@/lib/constants/task-status";

export default async function MyTasksPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; priority?: string; contact?: string }>;
}) {
  const { status: filterStatus, priority: filterPriority, contact: filterContact } =
    await searchParams;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const [allTasks, { data: profile }] = await Promise.all([
    listMyTasks(supabase, user.id),
    supabase.from("profiles").select("role").eq("id", user.id).single(),
  ]);

  const role = (profile?.role ?? "member") as Role;

  // Tính effective status cho từng task
  const tasksWithEffective = allTasks.map((task) => ({
    ...task,
    effectiveStatus: computeEffectiveStatus(task.status, task.deadline),
  }));

  // Lọc dữ liệu theo searchParams
  let filteredTasks = tasksWithEffective;

  if (filterStatus) {
    filteredTasks = filteredTasks.filter(
      (t) => t.effectiveStatus === filterStatus || t.status === filterStatus,
    );
  }
  if (filterPriority) {
    filteredTasks = filteredTasks.filter((t) => t.priority === filterPriority);
  }
  if (filterContact) {
    filteredTasks = filteredTasks.filter((t) =>
      t.contacts.some((c) => c.contactName === filterContact),
    );
  }

  // Rút danh sách đầu mối phối hợp duy nhất
  const uniqueContacts = [
    ...new Set(
      allTasks
        .flatMap((t) => t.contacts.map((c) => c.contactName))
        .filter((c): c is string => c !== null && c.trim() !== ""),
    ),
  ].sort();

  // Lấy dependencies cho mỗi task + danh sách task linkable
  const depsMap = new Map<string, DependencyInfo[]>();
  const linkableMap = new Map<string, LinkableTask[]>();

  // Gom task theo project để biết task nào cùng project
  const tasksByProject = new Map<string, typeof filteredTasks>();
  for (const task of filteredTasks) {
    const list = tasksByProject.get(task.projectId) ?? [];
    list.push(task);
    tasksByProject.set(task.projectId, list);
  }

  // Fetch dependencies cho mỗi task
  await Promise.all(
    filteredTasks.map(async (task) => {
      try {
        const deps = await listTaskDependencies(supabase, task.id);
        depsMap.set(
          task.id,
          deps.map((d) => ({
            id: d.id,
            dependsOnTaskId: d.dependsOnTaskId,
            dependsOnTitle: d.dependsOnTitle,
            dependsOnStatus: d.dependsOnStatus,
            projectName: d.projectName,
          })),
        );
      } catch {
        depsMap.set(task.id, []);
      }
    }),
  );

  // Tính linkable tasks (task cùng project, loại trừ chính mình + đã liên kết)
  for (const task of filteredTasks) {
    const deps = depsMap.get(task.id) ?? [];
    const linkedIds = new Set([task.id, ...deps.map((d) => d.dependsOnTaskId)]);
    const sameProjectTasks = allTasks.filter(
      (t) => t.projectId === task.projectId && !linkedIds.has(t.id),
    );
    linkableMap.set(
      task.id,
      sameProjectTasks.map((t) => ({
        id: t.id,
        title: t.title,
        projectName: t.projectName,
      })),
    );
  }

  // Thống kê nhanh
  const totalCount = allTasks.length;
  const completedCount = tasksWithEffective.filter((t) => t.effectiveStatus === "completed").length;
  const overdueCount = tasksWithEffective.filter((t) => t.effectiveStatus === "overdue").length;
  const highPriorityCount = allTasks.filter((t) => t.priority === "high").length;

  return (
    <div className="mx-auto max-w-3xl">
      <SectionHeader icon={ListTodo} title="Việc của tôi" />

      {/* Thống kê nhanh */}
      <div className="mb-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
        <StatCard label="Tổng" value={totalCount} />
        <StatCard label="Hoàn thành" value={completedCount} color="text-emerald-600" />
        <StatCard label="Trễ hạn" value={overdueCount} color="text-viettel-red" />
        <StatCard label="Quan trọng" value={highPriorityCount} color="text-amber-600" />
      </div>

      {/* Bộ lọc */}
      <div className="mb-4">
        <Suspense>
          <MyTasksFilter contacts={uniqueContacts} />
        </Suspense>
      </div>

      {filteredTasks.length === 0 ? (
        <Card className="text-center text-sm text-gray-2">
          {allTasks.length === 0
            ? "Bạn chưa được giao task nào."
            : "Không có task nào khớp bộ lọc."}
        </Card>
      ) : (
        <div className="flex flex-col gap-3">
          {filteredTasks.map((task) => {
            const effectiveStatus = task.effectiveStatus;
            // Kiểm tra quyền: user luôn là assignee (vì đây là "Việc của tôi")
            // PM/Admin có quyền quản lý thêm (đổi priority, tạo liên kết)
            const isAssignee = true;

            // Kiểm tra PM của project: cần thêm query — ở đây simplify: nếu role là admin hoặc pm thì cho quản lý
            const canManage = role === "admin" || role === "pm";

            const deps = depsMap.get(task.id) ?? [];
            const linkables = linkableMap.get(task.id) ?? [];

            return (
              <Card
                key={task.id}
                className={cn(
                  "border-l-4 transition-all",
                  TASK_ROW_ACCENT[effectiveStatus],
                )}
              >
                {/* Hàng trên: tiêu đề + badge trạng thái/ưu tiên */}
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <Link
                      href={`/projects/${task.projectId}/tasks/${task.id}`}
                      className="font-medium text-ink hover:text-viettel-red"
                    >
                      {task.title}
                    </Link>
                    <p className="mt-0.5 text-xs text-gray-2">
                      {task.projectName} · {task.phaseName}
                      {task.department && ` · ${task.department}`}
                      {task.deadline &&
                        ` · Hạn: ${new Date(task.deadline).toLocaleDateString("vi-VN")}`}
                    </p>
                    {task.contacts.length > 0 && (
                      <p className="mt-0.5 text-xs text-gray-2">
                        📞 Đầu mối: {task.contacts.map((c) =>
                          [c.contactName, c.organization].filter(Boolean).join(" - ")
                        ).join("; ")}
                      </p>
                    )}
                  </div>

                  <div className="flex shrink-0 flex-col items-end gap-1.5">
                    {/* Trạng thái: inline dropdown cho assignee */}
                    {isAssignee ? (
                      <TaskStatusSelect
                        status={effectiveStatus}
                        onChange={updateMyTaskStatusAction.bind(
                          null,
                          task.id,
                          task.projectId,
                        )}
                      />
                    ) : (
                      <TaskStatusBadge status={effectiveStatus} />
                    )}

                    {/* Mức ưu tiên */}
                    {canManage ? (
                      <TaskPrioritySelect
                        priority={task.priority as TaskPriority}
                        onChange={updateMyTaskPriorityAction.bind(
                          null,
                          task.id,
                          task.projectId,
                        )}
                      />
                    ) : (
                      <TaskPriorityBadge priority={task.priority as TaskPriority} />
                    )}
                  </div>
                </div>

                {/* Liên kết phụ thuộc */}
                <TaskDependencyBadge
                  dependencies={deps}
                  linkableTasks={linkables}
                  canManage={canManage}
                  onAdd={addDependencyAction.bind(null, task.id)}
                  onRemove={removeDependencyAction}
                />
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}

function StatCard({
  label,
  value,
  color,
}: {
  label: string;
  value: number;
  color?: string;
}) {
  return (
    <div className="rounded-lg border border-gray-3/60 bg-white px-3 py-2 text-center">
      <p className={cn("text-lg font-bold", color ?? "text-ink")}>{value}</p>
      <p className="text-xs text-gray-2">{label}</p>
    </div>
  );
}
