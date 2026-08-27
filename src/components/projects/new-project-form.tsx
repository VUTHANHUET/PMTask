"use client";

import { useState, useActionState } from "react";
import Link from "next/link";
import { Workflow, Layers, CheckSquare, Sparkles } from "lucide-react";
import { Button, Card } from "@/components/ui";
import type { ActionState } from "@/app/(dashboard)/projects/actions";
import { createProjectAction } from "@/app/(dashboard)/projects/actions";
import type { ProjectTemplateSummary } from "@/lib/data/project-templates";

interface NewProjectFormProps {
  templates?: ProjectTemplateSummary[];
}

const initialState: ActionState = { error: null };

export function NewProjectForm({ templates = [] }: NewProjectFormProps) {
  const [state, formAction, pending] = useActionState(createProjectAction, initialState);

  const defaultTmpl = templates.find((t) => t.isDefault) || templates[0];
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>(
    defaultTmpl?.id || "",
  );

  const currentTemplate =
    templates.find((t) => t.id === selectedTemplateId) || defaultTmpl;

  return (
    <Card className="max-w-2xl">
      <div className="mb-6 flex items-center justify-between border-b border-gray-3 pb-4">
        <div>
          <h1 className="text-xl font-bold text-ink">Tạo dự án mới</h1>
          <p className="text-xs text-gray-1">
            Khởi tạo dự án và tự động thiết lập các giai đoạn & đầu việc theo mẫu quy trình.
          </p>
        </div>
        <Link
          href="/project-templates"
          className="flex items-center gap-1 text-xs font-semibold text-viettel-red hover:underline"
        >
          <Workflow className="h-3.5 w-3.5" />
          <span>Quản lý mẫu quy trình</span>
        </Link>
      </div>

      {/* AI Fast Action */}
      <div className="mb-5 flex items-center justify-between rounded-xl border border-viettel-red/20 bg-gradient-to-r from-red-50/70 to-rose-50/40 p-3.5 shadow-2xs">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-viettel-red text-white shadow-xs">
            <Sparkles className="h-4 w-4" />
          </div>
          <div>
            <p className="text-xs font-bold text-ink">Bạn có file Kế hoạch / Phụ lục công việc Word (.docx)?</p>
            <p className="text-[11px] text-gray-1">AI có thể tự động bóc tách thành toàn bộ giai đoạn & đầu việc cho bạn.</p>
          </div>
        </div>
        <Link href="/project-templates/new">
          <Button type="button" variant="secondary" className="text-xs bg-white text-viettel-red border-viettel-red/30 font-semibold whitespace-nowrap">
            <Sparkles className="h-3.5 w-3.5 mr-1" />
            Tạo template từ File
          </Button>
        </Link>
      </div>

      <form action={formAction} className="flex flex-col gap-4">
        {/* Project Name */}
        <label className="flex flex-col gap-1 text-sm font-semibold text-ink">
          Tên dự án <span className="text-viettel-red">*</span>
          <input
            name="name"
            required
            placeholder="VD: Triển khai Hệ thống DB Firewall"
            className="rounded-lg border border-gray-3 px-3 py-2 text-sm text-ink outline-none transition-colors focus:border-viettel-red"
          />
        </label>

        {/* Partner Name */}
        <label className="flex flex-col gap-1 text-sm font-semibold text-ink">
          Đối tác <span className="text-viettel-red">*</span>
          <input
            name="partnerName"
            required
            placeholder="VD: FPT, VNPT, Huawei, ZTE, Cisco..."
            className="rounded-lg border border-gray-3 px-3 py-2 text-sm text-ink outline-none transition-colors focus:border-viettel-red"
          />
        </label>

        {/* Dates */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <label className="flex flex-col gap-1 text-sm font-semibold text-ink">
            Ngày bắt đầu <span className="text-viettel-red">*</span>
            <input
              type="date"
              name="plannedStart"
              required
              className="rounded-lg border border-gray-3 px-3 py-2 text-sm text-ink outline-none transition-colors focus:border-viettel-red"
            />
          </label>
          <label className="flex flex-col gap-1 text-sm font-semibold text-ink">
            Ngày kết thúc <span className="text-viettel-red">*</span>
            <input
              type="date"
              name="plannedEnd"
              required
              className="rounded-lg border border-gray-3 px-3 py-2 text-sm text-ink outline-none transition-colors focus:border-viettel-red"
            />
          </label>
        </div>

        {/* Project Template Selector */}
        {templates.length > 0 && (
          <div className="rounded-xl border border-gray-3 bg-surface/50 p-4">
            <label className="flex flex-col gap-1.5 text-sm font-semibold text-ink">
              <div className="flex items-center gap-1.5">
                <Workflow className="h-4 w-4 text-viettel-red" />
                <span>Mẫu quy trình áp dụng</span>
              </div>
              <select
                name="projectTemplateId"
                value={selectedTemplateId}
                onChange={(e) => setSelectedTemplateId(e.target.value)}
                className="rounded-lg border border-gray-3 bg-white px-3 py-2 text-sm text-ink outline-none transition-colors focus:border-viettel-red"
              >
                {templates.map((tmpl) => (
                  <option key={tmpl.id} value={tmpl.id}>
                    {tmpl.name} {tmpl.isDefault ? "(Mặc định)" : ""} — {tmpl.phaseCount} giai đoạn, {tmpl.taskCount} đầu việc
                  </option>
                ))}
              </select>
            </label>

            {currentTemplate && (
              <div className="mt-3 flex flex-col gap-1.5 text-xs text-gray-1 border-t border-gray-3/60 pt-2.5">
                <p className="line-clamp-2">
                  {currentTemplate.description || "Tự động thiết lập cấu trúc giai đoạn và đầu việc chuẩn."}
                </p>
                <div className="flex items-center gap-4 text-ink font-medium">
                  <span className="flex items-center gap-1">
                    <Layers className="h-3.5 w-3.5 text-viettel-red" />
                    <strong>{currentTemplate.phaseCount}</strong> giai đoạn
                  </span>
                  <span className="flex items-center gap-1">
                    <CheckSquare className="h-3.5 w-3.5 text-gray-1" />
                    <strong>{currentTemplate.taskCount}</strong> đầu việc mẫu
                  </span>
                </div>
              </div>
            )}
          </div>
        )}

        <p className="text-xs text-gray-2">
          Sau khi tạo, toàn bộ các giai đoạn và đầu việc từ mẫu quy trình sẽ được nhân bản thành dữ liệu riêng của dự án — bạn có thể thêm, sửa, xoá tự do.
        </p>

        {state.error && (
          <div className="rounded-lg bg-viettel-red/10 p-3 text-xs font-medium text-viettel-red">
            {state.error}
          </div>
        )}

        <div className="flex items-center gap-3 border-t border-gray-3 pt-3">
          <Button type="submit" disabled={pending}>
            {pending ? "Đang tạo..." : "Tạo dự án"}
          </Button>
          <Link href="/projects" className="text-sm text-gray-2 hover:underline">
            Huỷ
          </Link>
        </div>
      </form>
    </Card>
  );
}
