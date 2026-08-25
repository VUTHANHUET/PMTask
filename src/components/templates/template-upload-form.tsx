"use client";

import { useState, useActionState, useRef, useEffect } from "react";
import { UploadCloud, Plus, X, Loader2 } from "lucide-react";
import { Button } from "@/components/ui";
import {
  TEMPLATE_CATEGORY_OPTIONS,
  type TemplateCategory,
} from "@/lib/constants/template-categories";
import {
  uploadTemplateAction,
  type TemplateActionState,
} from "@/app/(dashboard)/templates/actions";

const initialState: TemplateActionState = { error: null, success: false };

export function TemplateUploadForm() {
  const [open, setOpen] = useState(false);
  const [state, formAction, pending] = useActionState(uploadTemplateAction, initialState);
  const formRef = useRef<HTMLFormElement>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  useEffect(() => {
    if (state.success) {
      setOpen(false);
      setSelectedFile(null);
      formRef.current?.reset();
    }
  }, [state.success]);

  if (!open) {
    return (
      <Button
        type="button"
        onClick={() => setOpen(true)}
        className="flex items-center gap-2"
      >
        <Plus className="h-4 w-4" />
        <span>Tải lên mẫu biểu</span>
      </Button>
    );
  }

  return (
    <div className="rounded-xl border border-gray-3 bg-white p-5 shadow-sm">
      <div className="mb-4 flex items-center justify-between">
        <div className="flex items-center gap-2 text-base font-bold text-ink">
          <UploadCloud className="h-5 w-5 text-viettel-red" />
          <span>Tải lên mẫu biểu / phụ lục mới</span>
        </div>
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="rounded p-1 text-gray-2 hover:bg-surface hover:text-ink"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <form ref={formRef} action={formAction} className="flex flex-col gap-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="flex flex-col gap-1 text-sm font-medium text-ink">
            Tên mẫu biểu <span className="text-viettel-red">*</span>
            <input
              name="name"
              required
              placeholder="VD: Biên bản nghiệm thu TAM chuẩn 2026"
              className="rounded-md border border-gray-3 px-3 py-2 text-sm outline-none focus:border-viettel-red"
            />
          </label>

          <label className="flex flex-col gap-1 text-sm font-medium text-ink">
            Phân loại danh mục <span className="text-viettel-red">*</span>
            <select
              name="category"
              required
              defaultValue="bien_ban_nghiem_thu"
              className="rounded-md border border-gray-3 bg-white px-3 py-2 text-sm outline-none focus:border-viettel-red"
            >
              {TEMPLATE_CATEGORY_OPTIONS.map((cat) => (
                <option key={cat.value} value={cat.value}>
                  {cat.label}
                </option>
              ))}
            </select>
          </label>
        </div>

        <label className="flex flex-col gap-1 text-sm font-medium text-ink">
          Mô tả / Hướng dẫn áp dụng
          <textarea
            name="description"
            rows={2}
            placeholder="Ghi chú về quy trình áp dụng, đối tượng sử dụng mẫu biểu này..."
            className="rounded-md border border-gray-3 px-3 py-2 text-sm outline-none focus:border-viettel-red"
          />
        </label>

        <label className="flex flex-col gap-1 text-sm font-medium text-ink">
          File mẫu (.docx, .xlsx, .pdf, .doc, .pptx) <span className="text-viettel-red">*</span>
          <div className="flex flex-col items-center justify-center rounded-lg border-2 border-dashed border-gray-3 bg-surface/50 p-6 text-center hover:border-viettel-red/50">
            <input
              type="file"
              name="file"
              required
              onChange={(e) => setSelectedFile(e.target.files?.[0] ?? null)}
              className="w-full text-xs text-gray-1 file:mr-4 file:rounded-md file:border-0 file:bg-viettel-red file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-white hover:file:bg-viettel-red-dark"
            />
            {selectedFile && (
              <p className="mt-2 text-xs text-emerald-600">
                Đã chọn: {selectedFile.name} ({(selectedFile.size / 1024).toFixed(1)} KB)
              </p>
            )}
          </div>
        </label>

        {state.error && (
          <p className="text-xs text-viettel-red-dark">{state.error}</p>
        )}

        <div className="flex items-center justify-end gap-3 pt-2">
          <Button
            type="button"
            variant="ghost"
            onClick={() => setOpen(false)}
            disabled={pending}
          >
            Huỷ
          </Button>
          <Button type="submit" disabled={pending} className="flex items-center gap-2">
            {pending ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Đang tải lên...</span>
              </>
            ) : (
              <span>Lưu mẫu biểu</span>
            )}
          </Button>
        </div>
      </form>
    </div>
  );
}
