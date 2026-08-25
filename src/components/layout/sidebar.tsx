"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  FolderKanban,
  ListTodo,
  Workflow,
  FolderArchive,
  Settings,
  ChevronsLeft,
  ChevronsRight,
} from "lucide-react";
import { useSyncExternalStore } from "react";
import { cn } from "@/lib/utils/cn";

const NAV_ITEMS = [
  { href: "/", label: "Tổng quan", icon: LayoutDashboard },
  { href: "/projects", label: "Dự án", icon: FolderKanban },
  { href: "/my-tasks", label: "Việc của tôi", icon: ListTodo },
  { href: "/project-templates", label: "Mẫu quy trình", icon: Workflow },
  { href: "/templates", label: "Mẫu biểu", icon: FolderArchive },
];

const ADMIN_NAV_ITEMS = [
  { href: "/settings", label: "Cài đặt", icon: Settings },
];

/**
 * Trạng thái thu gọn lưu ở localStorage, đọc qua useSyncExternalStore thay vì useState+useEffect —
 * server luôn render "mở rộng" (getServerSnapshot), client tự đồng bộ giá trị thật ngay sau khi
 * hydrate xong mà KHÔNG gây cảnh báo hydration mismatch (đây là cách React hỗ trợ sẵn cho đúng
 * tình huống "giá trị chỉ biết được ở client", khác hẳn việc gọi setState trong effect — kiểu đó
 * đã bị lint chặn ở kanban-board.tsx).
 */
const SIDEBAR_STORAGE_KEY = "pmtask-sidebar-collapsed";
const listeners = new Set<() => void>();
let cachedCollapsed = false;

if (typeof window !== "undefined") {
  try {
    cachedCollapsed = localStorage.getItem(SIDEBAR_STORAGE_KEY) === "true";
  } catch {
    // localStorage có thể bị chặn (private mode) — mặc định mở rộng, không vỡ trang.
  }
}

function subscribe(callback: () => void) {
  listeners.add(callback);
  return () => listeners.delete(callback);
}

function getSnapshot() {
  return cachedCollapsed;
}

function getServerSnapshot() {
  return false;
}

function setSidebarCollapsed(value: boolean) {
  cachedCollapsed = value;
  try {
    localStorage.setItem(SIDEBAR_STORAGE_KEY, String(value));
  } catch {
    // Không lưu được thì vẫn đổi được trong phiên hiện tại, chỉ không nhớ qua lần sau.
  }
  listeners.forEach((callback) => callback());
}

export function Sidebar({ showSettings = false }: { showSettings?: boolean }) {
  const pathname = usePathname();
  const collapsed = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  const allItems = showSettings ? [...NAV_ITEMS, ...ADMIN_NAV_ITEMS] : NAV_ITEMS;

  return (
    <aside
      className={cn(
        "sticky top-0 flex h-screen shrink-0 flex-col border-r border-gray-3 bg-white transition-[width] z-40",
        collapsed ? "w-16" : "w-56",
      )}
    >
      <div className="flex items-center justify-between px-4 py-5">
        <Link href="/" className="flex items-center gap-2">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo.jpg" alt="PMTask" className="h-8 w-8 shrink-0 rounded" />
          {!collapsed && (
            <span className="text-lg font-extrabold text-viettel-red">PMTask</span>
          )}
        </Link>
        <button
          type="button"
          onClick={() => setSidebarCollapsed(!collapsed)}
          aria-label={collapsed ? "Mở rộng thanh điều hướng" : "Thu gọn thanh điều hướng"}
          className={cn(
            "flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-gray-1 hover:bg-surface hover:text-viettel-red",
            collapsed && "mx-auto",
          )}
        >
          {collapsed ? (
            <ChevronsRight className="h-4 w-4" />
          ) : (
            <ChevronsLeft className="h-4 w-4" />
          )}
        </button>
      </div>
      <nav className="flex flex-col gap-1 px-3">
        {allItems.map((item) => {
          const active = item.href === "/"
            ? pathname === "/"
            : pathname === item.href || pathname.startsWith(`${item.href}/`);
          const Icon = item.icon;

          return (
            <Link
              key={item.href}
              href={item.href}
              title={collapsed ? item.label : undefined}
              className={cn(
                "flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium transition-colors",
                collapsed && "justify-center px-0",
                active
                  ? "bg-viettel-red/10 text-viettel-red"
                  : "text-gray-1 hover:bg-surface hover:text-ink",
              )}
            >
              <Icon className="h-4 w-4 shrink-0" />
              {!collapsed && item.label}
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
