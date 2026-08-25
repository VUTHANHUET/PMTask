"use client";

import { useActionState, useTransition, useRef } from "react";
import { Upload, Download, Trash2, FileText, FileSpreadsheet, FileImage, File } from "lucide-react";
import { Button } from "@/components/ui";
import type { AttachmentRow } from "@/lib/data/attachments";

interface ActionState {
  error: string | null;
}

const initialState: ActionState = { error: null };

function fileIcon(mimeType: string | null) {
  if (!mimeType) return File;
  if (mimeType.includes("pdf") || mimeType.includes("word")) return FileText;
  if (mimeType.includes("sheet") || mimeType.includes("excel")) return FileSpreadsheet;
  if (mimeType.startsWith("image/")) return FileImage;
  return File;
}

function formatSize(bytes: number | null): string {
  if (!bytes) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

interface TaskAttachmentsProps {
  attachments: AttachmentRow[];
  taskId: string;
  projectId: string;
  canUpload: boolean;
  canDelete: boolean;
  uploadAction: (
    taskId: string,
    projectId: string,
    prevState: ActionState,
    formData: FormData,
  ) => Promise<ActionState>;
  deleteAction: (
    attachmentId: string,
    taskId: string,
    projectId: string,
  ) => Promise<void>;
  downloadUrl: string;
}

function UploadForm({
  taskId,
  projectId,
  uploadAction,
}: {
  taskId: string;
  projectId: string;
  uploadAction: TaskAttachmentsProps["uploadAction"];
}) {
  const bound = uploadAction.bind(null, taskId, projectId);
  const [state, formAction, pending] = useActionState(bound, initialState);
  const formRef = useRef<HTMLFormElement>(null);

  return (
    <form
      ref={formRef}
      action={async (formData) => {
        await formAction(formData);
        formRef.current?.reset();
      }}
      className="flex items-center gap-2"
    >
      <label className="flex cursor-pointer items-center gap-1.5 rounded-md border border-dashed border-gray-3 px-3 py-2 text-xs text-gray-1 hover:border-viettel-red hover:text-viettel-red transition-colors">
        <Upload className="h-4 w-4" />
        <span>Chọn file</span>
        <input
          type="file"
          name="file"
          className="hidden"
          accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.png,.jpg,.jpeg,.webp,.txt"
          onChange={(e) => {
            if (e.target.files?.length) {
              formRef.current?.requestSubmit();
            }
          }}
        />
      </label>
      {pending && <span className="text-xs text-gray-2">Đang tải lên...</span>}
      {state.error && <span className="text-xs text-viettel-red-dark">{state.error}</span>}
    </form>
  );
}

export function TaskAttachments({
  attachments,
  taskId,
  projectId,
  canUpload,
  canDelete,
  uploadAction,
  deleteAction,
  downloadUrl,
}: TaskAttachmentsProps) {
  const [, startTransition] = useTransition();

  return (
    <div className="flex flex-col gap-3">
      {attachments.length === 0 && (
        <p className="text-sm text-gray-2">Chưa có file đính kèm.</p>
      )}

      {attachments.length > 0 && (
        <ul className="flex flex-col gap-2">
          {attachments.map((att) => {
            const Icon = fileIcon(att.mimeType);
            return (
              <li
                key={att.id}
                className="flex items-center justify-between gap-3 rounded-md bg-surface p-2.5 text-sm"
              >
                <div className="flex min-w-0 items-center gap-2">
                  <Icon className="h-4 w-4 shrink-0 text-gray-1" />
                  <div className="min-w-0">
                    <span className="block truncate font-medium text-ink">
                      {att.fileName}
                    </span>
                    <span className="block text-xs text-gray-2">
                      {formatSize(att.fileSize)}
                      {att.uploaderName && ` · ${att.uploaderName}`}
                      {" · "}
                      {new Date(att.createdAt).toLocaleDateString("vi-VN")}
                    </span>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-1">
                  <a
                    href={`${downloadUrl}?path=${encodeURIComponent(att.storagePath)}`}
                    className="rounded p-1.5 text-gray-1 hover:bg-sky-50 hover:text-sky-700"
                    title="Tải xuống"
                  >
                    <Download className="h-4 w-4" />
                  </a>

                  {canDelete && (
                    <button
                      type="button"
                      className="rounded p-1.5 text-gray-1 hover:bg-viettel-red/10 hover:text-viettel-red"
                      title="Xoá file"
                      onClick={() => {
                        if (window.confirm(`Xoá file "${att.fileName}"?`)) {
                          startTransition(() => {
                            void deleteAction(att.id, taskId, projectId);
                          });
                        }
                      }}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {canUpload && (
        <UploadForm
          taskId={taskId}
          projectId={projectId}
          uploadAction={uploadAction}
        />
      )}

      <p className="text-[10px] text-gray-2">
        Hỗ trợ: PDF, Word, Excel, PowerPoint, ảnh, text. Tối đa 10MB/file.
      </p>
    </div>
  );
}
