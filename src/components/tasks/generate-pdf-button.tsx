"use client";

import { useState, useRef, useEffect } from "react";
import {
  Sparkles,
  Loader2,
  Download,
  ChevronDown,
  Search,
  FileText,
  Check,
  FolderArchive,
  FileType,
} from "lucide-react";
import { Button } from "@/components/ui";
import {
  type DocumentTemplate,
  TEMPLATE_LABELS,
} from "@/lib/ai/templates";
import type { DocumentTemplateItem } from "@/lib/data/document-templates";
import { cn } from "@/lib/utils/cn";

interface GeneratePdfButtonProps {
  projectId: string;
  taskId: string;
  taskTitle: string;
  uploadedTemplates?: DocumentTemplateItem[];
}

interface StandardTemplateOption {
  type: "standard";
  value: DocumentTemplate;
  label: string;
  desc: string;
}

interface UploadedTemplateOption {
  type: "uploaded";
  template: DocumentTemplateItem;
  label: string;
  fileName: string;
  categoryLabel: string;
  baseTemplate: DocumentTemplate;
}

type TemplateOption = StandardTemplateOption | UploadedTemplateOption;

const STANDARD_TEMPLATES: StandardTemplateOption[] = [
  {
    type: "standard",
    value: "bien-ban-nghiem-thu",
    label: TEMPLATE_LABELS["bien-ban-nghiem-thu"],
    desc: "Nghiệm thu kỹ thuật, TAM, bàn giao nghiệm thu",
  },
  {
    type: "standard",
    value: "to-trinh-phe-duyet",
    label: TEMPLATE_LABELS["to-trinh-phe-duyet"],
    desc: "Trình duyệt kế hoạch, thiết kế LLD, phân công",
  },
  {
    type: "standard",
    value: "bien-ban-ban-giao",
    label: TEMPLATE_LABELS["bien-ban-ban-giao"],
    desc: "Bàn giao thiết bị, tài liệu, hiện trường",
  },
  {
    type: "standard",
    value: "bao-cao-tien-do",
    label: TEMPLATE_LABELS["bao-cao-tien-do"],
    desc: "Báo cáo tiến độ, vướng mắc và kế hoạch tiếp theo",
  },
  {
    type: "standard",
    value: "change-request",
    label: TEMPLATE_LABELS["change-request"],
    desc: "Yêu cầu thay đổi kèm MOP, rollback và test script",
  },
];

function mapCategoryToBaseTemplate(category: string): DocumentTemplate {
  switch (category) {
    case "to_trinh":
      return "to-trinh-phe-duyet";
    case "ban_giao":
      return "bien-ban-ban-giao";
    case "bao_cao":
      return "bao-cao-tien-do";
    case "cr_mop":
      return "change-request";
    case "bien_ban_nghiem_thu":
    case "phu_luc":
    case "khac":
    default:
      return "bien-ban-nghiem-thu";
  }
}

export function GeneratePdfButton({
  projectId,
  taskId,
  uploadedTemplates = [],
}: GeneratePdfButtonProps) {
  const [selectedOption, setSelectedOption] = useState<TemplateOption>(
    STANDARD_TEMPLATES[0],
  );
  const [outputFormat, setOutputFormat] = useState<"docx" | "pdf">("docx");
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Auto-suggest format: if uploaded docx, default to docx
  useEffect(() => {
    if (selectedOption.type === "uploaded" && selectedOption.fileName.endsWith(".docx")) {
      setOutputFormat("docx");
    }
  }, [selectedOption]);

  // Close dropdown on outside click
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Focus search input when dropdown opens
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => searchInputRef.current?.focus(), 50);
    } else {
      setSearchQuery("");
    }
  }, [isOpen]);

  // Map uploaded templates
  const uploadedOptions: UploadedTemplateOption[] = uploadedTemplates.map((t) => ({
    type: "uploaded",
    template: t,
    label: t.name,
    fileName: t.fileName,
    categoryLabel: t.category,
    baseTemplate: mapCategoryToBaseTemplate(t.category),
  }));

  // Filter options by search query
  const query = searchQuery.trim().toLowerCase();
  const filteredStandard = STANDARD_TEMPLATES.filter(
    (t) =>
      query === "" ||
      t.label.toLowerCase().includes(query) ||
      t.desc.toLowerCase().includes(query),
  );
  const filteredUploaded = uploadedOptions.filter(
    (t) =>
      query === "" ||
      t.label.toLowerCase().includes(query) ||
      t.fileName.toLowerCase().includes(query) ||
      t.categoryLabel.toLowerCase().includes(query),
  );

  const handleSelect = (option: TemplateOption) => {
    setSelectedOption(option);
    setIsOpen(false);
  };

  const handleGenerate = async () => {
    setLoading(true);
    setError(null);

    try {
      const templateType =
        selectedOption.type === "standard"
          ? selectedOption.value
          : selectedOption.baseTemplate;

      let url = `/api/projects/${projectId}/tasks/${taskId}/generate-pdf?template=${templateType}&format=${outputFormat}`;
      if (selectedOption.type === "uploaded") {
        url += `&uploadedTemplateId=${selectedOption.template.id}`;
      }

      const res = await fetch(url);

      if (!res.ok) {
        const data = await res.json().catch(() => null);
        throw new Error(data?.error || `Lỗi server: ${res.status}`);
      }

      const blob = await res.blob();
      const disposition = res.headers.get("Content-Disposition");
      let filename = `${templateType}.${outputFormat}`;
      if (disposition && disposition.includes("filename*=")) {
        const match = disposition.match(/filename\*=UTF-8''([^;]+)/);
        if (match?.[1]) filename = decodeURIComponent(match[1]);
      }

      const downloadUrl = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = downloadUrl;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(downloadUrl);
    } catch (err: any) {
      setError(err?.message || "Đã xảy ra lỗi khi tạo văn bản.");
    } finally {
      setLoading(false);
    }
  };

  const isUploadedDocx =
    selectedOption.type === "uploaded" &&
    selectedOption.fileName.endsWith(".docx");

  return (
    <div className="flex flex-col gap-3.5 rounded-xl border border-gray-3 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-sm font-bold text-ink">
          <Sparkles className="h-4 w-4 text-viettel-red" />
          <span>Tạo văn bản AI theo mẫu biểu</span>
        </div>

        {/* Format Selector Pills */}
        <div className="flex items-center rounded-lg border border-gray-3 bg-surface p-0.5 text-xs font-semibold">
          <button
            type="button"
            onClick={() => setOutputFormat("docx")}
            className={cn(
              "flex items-center gap-1 rounded-md px-2.5 py-1 transition-colors",
              outputFormat === "docx"
                ? "bg-white text-viettel-red shadow-xs font-bold"
                : "text-gray-1 hover:text-ink",
            )}
            title="Tải về file Word (.docx) — Giữ nguyên 100% định dạng, font chữ và bảng biểu của mẫu đơn vị"
          >
            <span>Word (.docx)</span>
          </button>
          <button
            type="button"
            onClick={() => setOutputFormat("pdf")}
            className={cn(
              "flex items-center gap-1 rounded-md px-2.5 py-1 transition-colors",
              outputFormat === "pdf"
                ? "bg-white text-viettel-red shadow-xs font-bold"
                : "text-gray-1 hover:text-ink",
            )}
            title="Tải về file PDF (.pdf) — Định dạng chuẩn hành chính"
          >
            <span>PDF (.pdf)</span>
          </button>
        </div>
      </div>

      <p className="text-xs text-gray-1">
        {isUploadedDocx && outputFormat === "docx" ? (
          <span className="font-medium text-emerald-700">
            ✨ Hệ thống sẽ điền dữ liệu trực tiếp vào file Word gốc, giữ nguyên 100% font chữ Times New Roman, bảng biểu, căn lề và bố cục của đơn vị.
          </span>
        ) : (
          "AI tự động trích xuất thông tin tiến độ dự án, đối tác và đầu việc để tạo văn bản hoàn chỉnh."
        )}
      </p>

      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
        {/* Searchable Custom Combobox */}
        <div ref={dropdownRef} className="relative flex-1">
          <button
            type="button"
            onClick={() => setIsOpen(!isOpen)}
            disabled={loading}
            className="flex w-full items-center justify-between gap-2 rounded-lg border border-gray-3 bg-white px-3.5 py-2 text-left text-sm text-ink outline-none transition-colors hover:border-gray-2 focus:border-viettel-red"
          >
            <div className="flex min-w-0 items-center gap-2 truncate">
              {selectedOption.type === "uploaded" ? (
                <FolderArchive className="h-4 w-4 shrink-0 text-viettel-red" />
              ) : (
                <FileText className="h-4 w-4 shrink-0 text-gray-1" />
              )}
              <span className="truncate font-medium">
                {selectedOption.label}
              </span>
              {selectedOption.type === "uploaded" && (
                <span className="shrink-0 rounded bg-gray-3/60 px-1.5 py-0.2 text-[10px] text-gray-1">
                  {selectedOption.fileName}
                </span>
              )}
            </div>
            <ChevronDown className={cn("h-4 w-4 shrink-0 text-gray-2 transition-transform", isOpen && "rotate-180")} />
          </button>

          {/* Dropdown Menu */}
          {isOpen && (
            <div className="absolute top-full z-50 mt-1 max-h-72 w-full overflow-hidden rounded-xl border border-gray-3 bg-white shadow-xl animate-in fade-in-0 zoom-in-95">
              {/* Search Bar inside dropdown */}
              <div className="flex items-center gap-2 border-b border-gray-3 bg-surface/50 p-2.5">
                <Search className="h-4 w-4 text-gray-2" />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Tìm kiếm mẫu biểu, tên file..."
                  className="w-full bg-transparent text-xs text-ink outline-none placeholder:text-gray-2"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    className="text-[11px] text-gray-2 hover:text-ink"
                  >
                    Xoá
                  </button>
                )}
              </div>

              {/* Options List */}
              <div className="max-h-56 overflow-y-auto p-1.5 text-xs">
                {/* Uploaded Library Templates (Prioritized) */}
                {filteredUploaded.length > 0 && (
                  <div className="mb-2">
                    <div className="px-2.5 py-1 text-[10px] font-bold tracking-wider text-gray-2 uppercase">
                      Mẫu biểu đã tải lên ({filteredUploaded.length})
                    </div>
                    {filteredUploaded.map((opt) => {
                      const isSelected =
                        selectedOption.type === "uploaded" &&
                        selectedOption.template.id === opt.template.id;

                      return (
                        <button
                          key={opt.template.id}
                          type="button"
                          onClick={() => handleSelect(opt)}
                          className={cn(
                            "flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left transition-colors",
                            isSelected
                              ? "bg-viettel-red/10 text-viettel-red font-medium"
                              : "text-ink hover:bg-surface",
                          )}
                        >
                          <div className="flex min-w-0 flex-col pr-2">
                            <span className="truncate font-semibold">{opt.label}</span>
                            <span className="truncate text-[11px] text-gray-2">
                              Tệp: {opt.fileName}
                            </span>
                          </div>
                          {isSelected && <Check className="h-4 w-4 shrink-0 text-viettel-red" />}
                        </button>
                      );
                    })}
                  </div>
                )}

                {/* Standard System Templates */}
                {filteredStandard.length > 0 && (
                  <div>
                    <div className="px-2.5 py-1 text-[10px] font-bold tracking-wider text-gray-2 uppercase">
                      Mẫu chuẩn hệ thống
                    </div>
                    {filteredStandard.map((opt) => {
                      const isSelected =
                        selectedOption.type === "standard" &&
                        selectedOption.value === opt.value;

                      return (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => handleSelect(opt)}
                          className={cn(
                            "flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left transition-colors",
                            isSelected
                              ? "bg-viettel-red/10 text-viettel-red font-medium"
                              : "text-ink hover:bg-surface",
                          )}
                        >
                          <div className="flex flex-col">
                            <span className="font-semibold">{opt.label}</span>
                            <span className="text-[11px] text-gray-2">{opt.desc}</span>
                          </div>
                          {isSelected && <Check className="h-4 w-4 shrink-0 text-viettel-red" />}
                        </button>
                      );
                    })}
                  </div>
                )}

                {filteredStandard.length === 0 && filteredUploaded.length === 0 && (
                  <div className="p-4 text-center text-gray-2">
                    Không tìm thấy mẫu biểu phù hợp
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Action Button */}
        <Button
          type="button"
          onClick={handleGenerate}
          disabled={loading}
          className="flex items-center justify-center gap-2 whitespace-nowrap px-4 py-2"
        >
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Đang xử lý {outputFormat.toUpperCase()}...</span>
            </>
          ) : (
            <>
              <Download className="h-4 w-4" />
              <span>Tạo văn bản ({outputFormat.toUpperCase()})</span>
            </>
          )}
        </Button>
      </div>

      {error && (
        <div className="rounded-lg bg-viettel-red/10 p-3 text-xs text-viettel-red">
          {error}
        </div>
      )}
    </div>
  );
}
