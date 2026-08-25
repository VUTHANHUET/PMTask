"use client";

import { useState, useTransition } from "react";
import {
  FileText,
  FileSpreadsheet,
  FileCode,
  File,
  Download,
  Trash2,
  Search,
  FolderArchive,
  Calendar,
  User,
} from "lucide-react";
import {
  TEMPLATE_CATEGORY_MAP,
  TEMPLATE_CATEGORY_OPTIONS,
  type TemplateCategory,
} from "@/lib/constants/template-categories";
import type { DocumentTemplateItem } from "@/lib/data/document-templates";
import { cn } from "@/lib/utils/cn";

interface TemplateListProps {
  templates: DocumentTemplateItem[];
  canManage: boolean;
  deleteAction: (templateId: string) => Promise<{ error: string | null }>;
}

function getFileIcon(fileName: string, mimeType: string) {
  const ext = fileName.split(".").pop()?.toLowerCase();
  if (ext === "xlsx" || ext === "xls" || mimeType.includes("sheet") || mimeType.includes("excel")) {
    return <FileSpreadsheet className="h-7 w-7 text-emerald-600" />;
  }
  if (ext === "docx" || ext === "doc" || mimeType.includes("word")) {
    return <FileText className="h-7 w-7 text-sky-600" />;
  }
  if (ext === "pdf" || mimeType.includes("pdf")) {
    return <FileText className="h-7 w-7 text-viettel-red" />;
  }
  if (ext === "txt" || ext === "md" || ext === "json") {
    return <FileCode className="h-7 w-7 text-slate-600" />;
  }
  return <File className="h-7 w-7 text-gray-1" />;
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function TemplateList({
  templates,
  canManage,
  deleteAction,
}: TemplateListProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  // Filter templates
  const filteredTemplates = templates.filter((t) => {
    const matchCategory =
      selectedCategory === "all" || t.category === selectedCategory;
    const matchSearch =
      searchQuery.trim() === "" ||
      t.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.fileName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (t.description && t.description.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchCategory && matchSearch;
  });

  const countsByCategory = templates.reduce((acc, t) => {
    acc[t.category] = (acc[t.category] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  const handleDelete = (id: string, name: string) => {
    if (!window.confirm(`Xoá mẫu biểu "${name}" khỏi hệ thống?`)) return;
    setDeletingId(id);
    startTransition(async () => {
      await deleteAction(id);
      setDeletingId(null);
    });
  };

  return (
    <div className="flex flex-col gap-5">
      {/* Category Tabs */}
      <div className="flex flex-wrap items-center gap-1.5 border-b border-gray-3 pb-3">
        <button
          type="button"
          onClick={() => setSelectedCategory("all")}
          className={cn(
            "flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition-colors",
            selectedCategory === "all"
              ? "bg-viettel-red text-white"
              : "bg-surface text-gray-1 hover:bg-gray-3/50 hover:text-ink",
          )}
        >
          <span>Tất cả</span>
          <span className="rounded-full bg-white/20 px-1.5 py-0.2 text-[10px]">
            {templates.length}
          </span>
        </button>

        {TEMPLATE_CATEGORY_OPTIONS.map((cat) => {
          const count = countsByCategory[cat.value] || 0;
          return (
            <button
              key={cat.value}
              type="button"
              onClick={() => setSelectedCategory(cat.value)}
              className={cn(
                "flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition-colors",
                selectedCategory === cat.value
                  ? "bg-viettel-red text-white"
                  : "bg-surface text-gray-1 hover:bg-gray-3/50 hover:text-ink",
              )}
            >
              <span>{cat.label}</span>
              {count > 0 && (
                <span
                  className={cn(
                    "rounded-full px-1.5 py-0.2 text-[10px]",
                    selectedCategory === cat.value
                      ? "bg-white/20"
                      : "bg-gray-3 text-gray-1",
                  )}
                >
                  {count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Search bar */}
      <div className="flex items-center gap-2 rounded-lg border border-gray-3 bg-white px-3 py-2">
        <Search className="h-4 w-4 text-gray-2" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Tìm kiếm theo tên mẫu biểu, tên file..."
          className="flex-1 text-sm text-ink outline-none placeholder:text-gray-2"
        />
        {searchQuery && (
          <button
            type="button"
            onClick={() => setSearchQuery("")}
            className="text-xs text-gray-2 hover:text-ink"
          >
            Xoá
          </button>
        )}
      </div>

      {/* Templates Grid */}
      {filteredTemplates.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-gray-3 bg-white p-12 text-center">
          <FolderArchive className="mb-3 h-10 w-10 text-gray-3" />
          <p className="text-sm font-medium text-ink">Không có mẫu biểu nào</p>
          <p className="mt-1 text-xs text-gray-2">
            {searchQuery || selectedCategory !== "all"
              ? "Không tìm thấy kết quả phù hợp với bộ lọc."
              : "Chưa có mẫu biểu nào được tải lên hệ thống."}
          </p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredTemplates.map((template) => {
            const catInfo = TEMPLATE_CATEGORY_MAP[template.category];
            const isDeleting = deletingId === template.id && isPending;

            return (
              <div
                key={template.id}
                className="flex flex-col justify-between rounded-xl border border-gray-3 bg-white p-4 transition-all hover:border-gray-2 hover:shadow-sm"
              >
                <div>
                  {/* Header: Icon + Category Badge */}
                  <div className="mb-3 flex items-start justify-between gap-2">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-surface">
                      {getFileIcon(template.fileName, template.fileType)}
                    </div>
                    <span className="rounded bg-viettel-red/10 px-2 py-0.5 text-[11px] font-medium text-viettel-red">
                      {catInfo?.label || template.category}
                    </span>
                  </div>

                  {/* Title & Description */}
                  <h3 className="line-clamp-2 text-sm font-bold text-ink" title={template.name}>
                    {template.name}
                  </h3>

                  {template.description && (
                    <p
                      className="mt-1.5 line-clamp-2 text-xs text-gray-1"
                      title={template.description}
                    >
                      {template.description}
                    </p>
                  )}
                </div>

                {/* File info & Actions */}
                <div className="mt-4 border-t border-gray-3/60 pt-3">
                  <div className="mb-3 flex flex-col gap-1 text-[11px] text-gray-2">
                    <span className="truncate" title={template.fileName}>
                      Tệp: {template.fileName} ({formatFileSize(template.fileSize)})
                    </span>
                    <div className="flex items-center justify-between gap-2">
                      <span className="flex items-center gap-1">
                        <Calendar className="h-3 w-3" />
                        {new Date(template.createdAt).toLocaleDateString("vi-VN")}
                      </span>
                      {template.uploaderName && (
                        <span className="flex items-center gap-1 truncate" title={template.uploaderName}>
                          <User className="h-3 w-3" />
                          {template.uploaderName}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <a
                      href={`/api/templates/${template.id}/download`}
                      className="flex flex-1 items-center justify-center gap-1.5 rounded-md bg-viettel-red px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-viettel-red-dark"
                    >
                      <Download className="h-3.5 w-3.5" />
                      <span>Tải về</span>
                    </a>

                    {canManage && (
                      <button
                        type="button"
                        onClick={() => handleDelete(template.id, template.name)}
                        disabled={isDeleting}
                        className="rounded-md border border-gray-3 p-1.5 text-gray-2 transition-colors hover:border-viettel-red hover:bg-viettel-red/10 hover:text-viettel-red disabled:opacity-50"
                        title="Xoá mẫu biểu"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
