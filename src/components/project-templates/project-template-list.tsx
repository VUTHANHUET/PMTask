"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Workflow,
  Plus,
  Layers,
  CheckSquare,
  Star,
  Edit2,
  Trash2,
  Calendar,
} from "lucide-react";
import { Button, Card } from "@/components/ui";
import { deleteProjectTemplateAction } from "@/app/(dashboard)/project-templates/actions";
import type { ProjectTemplateSummary } from "@/lib/data/project-templates";

interface ProjectTemplateListProps {
  templates: ProjectTemplateSummary[];
  canManage: boolean;
}

export function ProjectTemplateList({
  templates,
  canManage,
}: ProjectTemplateListProps) {
  const [items, setItems] = useState<ProjectTemplateSummary[]>(templates);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Bạn có chắc chắn muốn xoá mẫu quy trình "${name}"?`)) return;

    setDeletingId(id);
    try {
      await deleteProjectTemplateAction(id);
      setItems((prev) => prev.filter((item) => item.id !== id));
    } catch (err: any) {
      alert(err.message || "Lỗi khi xoá mẫu quy trình");
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-ink">Mẫu quy trình dự án</h1>
          <p className="text-xs text-gray-1">
            Quản lý các bộ quy trình mẫu chuẩn và chuyên biệt để tự động thiết lập giai đoạn & công việc khi tạo dự án mới.
          </p>
        </div>

        {canManage && (
          <Link href="/project-templates/new">
            <Button className="flex items-center gap-1.5 whitespace-nowrap">
              <Plus className="h-4 w-4" />
              <span>Tạo mẫu mới</span>
            </Button>
          </Link>
        )}
      </div>

      {/* Grid of Templates */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {items.map((tmpl) => (
          <Card
            key={tmpl.id}
            className="flex flex-col justify-between border border-gray-3 transition-shadow hover:shadow-md"
          >
            <div>
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-viettel-red/10 text-viettel-red">
                    <Workflow className="h-5 w-5" />
                  </div>
                  <h2 className="text-base font-bold text-ink">{tmpl.name}</h2>
                </div>
                {tmpl.isDefault && (
                  <span className="flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                    <Star className="h-3 w-3 fill-emerald-600 text-emerald-600" />
                    <span>Mặc định</span>
                  </span>
                )}
              </div>

              <p className="mt-3 text-xs text-gray-1 line-clamp-2">
                {tmpl.description || "Chưa có mô tả chi tiết."}
              </p>

              <div className="mt-4 flex items-center gap-4 border-t border-gray-3/60 pt-3 text-xs text-ink">
                <div className="flex items-center gap-1.5">
                  <Layers className="h-4 w-4 text-viettel-red" />
                  <span>
                    <strong>{tmpl.phaseCount}</strong> giai đoạn
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <CheckSquare className="h-4 w-4 text-gray-1" />
                  <span>
                    <strong>{tmpl.taskCount}</strong> đầu việc
                  </span>
                </div>
              </div>
            </div>

            <div className="mt-4 flex items-center justify-between border-t border-gray-3/60 pt-3 text-xs">
              <span className="text-[11px] text-gray-2">
                {new Date(tmpl.createdAt).toLocaleDateString("vi-VN")}
              </span>

              {canManage && (
                <div className="flex items-center gap-2">
                  <Link
                    href={`/project-templates/${tmpl.id}`}
                    className="flex items-center gap-1 rounded px-2 py-1 font-medium text-gray-1 hover:bg-surface hover:text-ink"
                  >
                    <Edit2 className="h-3.5 w-3.5" />
                    <span>Chỉnh sửa</span>
                  </Link>

                  {!tmpl.isDefault && (
                    <button
                      type="button"
                      onClick={() => handleDelete(tmpl.id, tmpl.name)}
                      disabled={deletingId === tmpl.id}
                      className="flex items-center gap-1 rounded px-2 py-1 font-medium text-viettel-red hover:bg-viettel-red/10"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>Xoá</span>
                    </button>
                  )}
                </div>
              )}
            </div>
          </Card>
        ))}

        {items.length === 0 && (
          <div className="col-span-full rounded-xl border border-dashed border-gray-3 p-8 text-center text-gray-2">
            Chưa có mẫu quy trình nào. Bấm "Tạo mẫu mới" để bắt đầu.
          </div>
        )}
      </div>
    </div>
  );
}
