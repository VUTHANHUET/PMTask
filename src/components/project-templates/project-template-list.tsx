"use client";

import { useState, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Workflow,
  Plus,
  Layers,
  CheckSquare,
  Star,
  Edit2,
  Trash2,
  Sparkles,
  UploadCloud,
  FileText,
  Loader2,
  AlertCircle,
  CheckCircle2,
} from "lucide-react";
import { Button, Card } from "@/components/ui";
import {
  deleteProjectTemplateAction,
  parseProjectTemplateFromFileAction,
  loadSamplePl2TemplateAction,
  createProjectTemplateAction,
} from "@/app/(dashboard)/project-templates/actions";
import type { ProjectTemplateSummary } from "@/lib/data/project-templates";

interface ProjectTemplateListProps {
  templates: ProjectTemplateSummary[];
  canManage: boolean;
}

export function ProjectTemplateList({
  templates,
  canManage,
}: ProjectTemplateListProps) {
  const router = useRouter();
  const [items, setItems] = useState<ProjectTemplateSummary[]>(templates);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  // State xử lý AI Upload nhanh từ danh sách
  const [isAiLoading, setIsAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiSuccessMessage, setAiSuccessMessage] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleCreateFromGenerated = async (generated: {
    name: string;
    description: string;
    phases: Array<{
      name: string;
      description?: string;
      tasks: Array<{
        title: string;
        description?: string;
        defaultDepartment?: string;
        requiresApproval?: boolean;
      }>;
    }>;
  }) => {
    const formData = new FormData();
    formData.append("name", generated.name || "Mẫu quy trình từ file");
    formData.append("description", generated.description || "");
    formData.append("isDefault", "false");
    formData.append("structure", JSON.stringify(generated.phases));

    const res = await createProjectTemplateAction({ error: null }, formData);
    if (res.error) {
      setAiError(res.error);
    } else {
      setAiSuccessMessage(`Đã tạo thành công mẫu quy trình "${generated.name}" gồm ${generated.phases.length} giai đoạn!`);
      router.refresh();
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsAiLoading(true);
    setAiError(null);
    setAiSuccessMessage(null);

    const formData = new FormData();
    formData.append("file", file);

    try {
      const res = await parseProjectTemplateFromFileAction(formData);
      if (res.error) {
        setAiError(res.error);
      } else if (res.data) {
        await handleCreateFromGenerated(res.data);
      }
    } catch (err: any) {
      setAiError(err?.message || "Lỗi xử lý file");
    } finally {
      setIsAiLoading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleLoadSamplePl2 = async () => {
    setIsAiLoading(true);
    setAiError(null);
    setAiSuccessMessage(null);

    try {
      const res = await loadSamplePl2TemplateAction();
      if (res.error) {
        setAiError(res.error);
      } else if (res.data) {
        await handleCreateFromGenerated(res.data);
      }
    } catch (err: any) {
      setAiError(err?.message || "Lỗi nạp file mẫu");
    } finally {
      setIsAiLoading(false);
    }
  };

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
          <div className="flex items-center gap-2">
            <Link href="/project-templates/new">
              <Button className="flex items-center gap-1.5 whitespace-nowrap">
                <Plus className="h-4 w-4" />
                <span>Tạo mẫu mới</span>
              </Button>
            </Link>
          </div>
        )}
      </div>

      {/* AI File Import Banner */}
      {canManage && (
        <div className="rounded-xl border border-viettel-red/20 bg-gradient-to-r from-red-50/80 via-rose-50/50 to-amber-50/60 p-4.5 shadow-2xs">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-viettel-red text-white shadow-xs">
                <Sparkles className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-ink">
                  Tạo nhanh Mẫu quy trình bằng AI từ File Kế hoạch / Phụ lục
                </h2>
                <p className="text-xs text-gray-1">
                  Tải lên file Word (.docx) chứa bảng kế hoạch triển khai để AI tự động phân tích giai đoạn và bóc tách toàn bộ đầu việc.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <input
                ref={fileInputRef}
                type="file"
                accept=".docx,.doc,.txt"
                onChange={handleFileUpload}
                className="hidden"
              />

              <Button
                type="button"
                variant="secondary"
                onClick={() => fileInputRef.current?.click()}
                disabled={isAiLoading}
                className="text-xs bg-white hover:bg-surface border-viettel-red/30 text-viettel-red font-semibold"
              >
                {isAiLoading ? (
                  <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" />
                ) : (
                  <UploadCloud className="h-3.5 w-3.5 mr-1.5" />
                )}
                <span>Tải file Word (.docx)</span>
              </Button>

              <Button
                type="button"
                variant="primary"
                onClick={handleLoadSamplePl2}
                disabled={isAiLoading}
                className="text-xs shadow-xs"
              >
                {isAiLoading ? (
                  <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" />
                ) : (
                  <FileText className="h-3.5 w-3.5 mr-1.5" />
                )}
                <span>Dùng mẫu Phụ lục II Viettel</span>
              </Button>
            </div>
          </div>

          {isAiLoading && (
            <div className="mt-3 flex items-center gap-2 rounded-lg bg-white/90 p-3 text-xs text-viettel-red font-semibold animate-pulse border border-viettel-red/30">
              <Loader2 className="h-4 w-4 animate-spin shrink-0" />
              <span>Trợ lý AI đang đọc file Word và tự động bóc tách các giai đoạn & đầu việc...</span>
            </div>
          )}

          {aiError && (
            <div className="mt-3 flex items-center gap-2 rounded-lg bg-red-50 p-2.5 text-xs text-red-700 border border-red-200">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{aiError}</span>
            </div>
          )}

          {aiSuccessMessage && (
            <div className="mt-3 flex items-center gap-2 rounded-lg bg-emerald-50 p-2.5 text-xs text-emerald-800 border border-emerald-200">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
              <span>{aiSuccessMessage}</span>
            </div>
          )}
        </div>
      )}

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
                  <h3 className="text-base font-bold text-ink">{tmpl.name}</h3>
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
