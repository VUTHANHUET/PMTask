"use client";

import { useState, useRef, useActionState } from "react";
import Link from "next/link";
import {
  Plus,
  Trash2,
  Layers,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Workflow,
  Sparkles,
  UploadCloud,
  FileText,
  Loader2,
  AlertCircle,
  FileSpreadsheet,
} from "lucide-react";
import { Button, Card } from "@/components/ui";
import { DEPARTMENTS } from "@/lib/constants/departments";
import type {
  ProjectTemplateDetail,
  PhaseTemplateItem,
} from "@/lib/data/project-templates";
import {
  type TemplateActionState,
  parseProjectTemplateFromFileAction,
  loadSamplePl2TemplateAction,
} from "@/app/(dashboard)/project-templates/actions";

interface ProjectTemplateFormProps {
  initialData?: ProjectTemplateDetail | null;
  action: (prevState: TemplateActionState, formData: FormData) => Promise<TemplateActionState>;
  title: string;
}

interface FormPhase {
  name: string;
  description: string;
  tasks: Array<{
    title: string;
    description: string;
    defaultDepartment: string;
    requiresApproval: boolean;
  }>;
}

export function ProjectTemplateForm({
  initialData,
  action,
  title,
}: ProjectTemplateFormProps) {
  const [state, formAction, pending] = useActionState(action, { error: null });

  const [name, setName] = useState(initialData?.name || "");
  const [description, setDescription] = useState(initialData?.description || "");
  const [isDefault, setIsDefault] = useState(initialData?.isDefault || false);

  const [phases, setPhases] = useState<FormPhase[]>(() => {
    if (initialData?.phases && initialData.phases.length > 0) {
      return initialData.phases.map((p) => ({
        name: p.name,
        description: p.description || "",
        tasks: (p.tasks || []).map((t) => ({
          title: t.title,
          description: t.description || "",
          defaultDepartment: t.defaultDepartment || "PM Viettel",
          requiresApproval: t.requiresApproval || false,
        })),
      }));
    }
    return [
      {
        name: "Giai đoạn 1: Chuẩn bị điều kiện đảm bảo",
        description: "Khảo sát và chuẩn bị điều kiện đảm bảo",
        tasks: [
          {
            title: "Kickoff với đối tác (phạm vi, tiến độ, vai trò)",
            description: "",
            defaultDepartment: "Đối tác",
            requiresApproval: false,
          },
        ],
      },
    ];
  });

  // State xử lý File Upload & AI Generation
  const [isParsing, setIsParsing] = useState(false);
  const [parseError, setParseError] = useState<string | null>(null);
  const [parseSuccessMessage, setParseSuccessMessage] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const applyGeneratedTemplate = (
    generated: {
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
    },
    sourceFileName?: string,
  ) => {
    if (generated.name) setName(generated.name);
    if (generated.description) setDescription(generated.description);
    if (sourceFileName) setFileName(sourceFileName);

    const formattedPhases: FormPhase[] = generated.phases.map((p) => ({
      name: p.name,
      description: p.description || "",
      tasks: p.tasks.map((t) => ({
        title: t.title,
        description: t.description || "",
        defaultDepartment: t.defaultDepartment || "PM Viettel",
        requiresApproval: Boolean(t.requiresApproval),
      })),
    }));

    setPhases(formattedPhases);

    const totalTasks = formattedPhases.reduce((acc, p) => acc + p.tasks.length, 0);
    setParseSuccessMessage(
      `Đã bóc tách thành công ${formattedPhases.length} giai đoạn và ${totalTasks} đầu việc vào form!`,
    );
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsParsing(true);
    setParseError(null);
    setParseSuccessMessage(null);

    const formData = new FormData();
    formData.append("file", file);

    try {
      const res = await parseProjectTemplateFromFileAction(formData);
      if (res.error) {
        setParseError(res.error);
      } else if (res.data) {
        applyGeneratedTemplate(res.data, file.name);
      }
    } catch (err: any) {
      setParseError(err?.message || "Lỗi xử lý file");
    } finally {
      setIsParsing(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleLoadSamplePl2 = async () => {
    setIsParsing(true);
    setParseError(null);
    setParseSuccessMessage(null);

    try {
      const res = await loadSamplePl2TemplateAction();
      if (res.error) {
        setParseError(res.error);
      } else if (res.data) {
        applyGeneratedTemplate(res.data, "PL II_Noi dung cong viec trien khai du an.docx");
      }
    } catch (err: any) {
      setParseError(err?.message || "Lỗi nạp file mẫu");
    } finally {
      setIsParsing(false);
    }
  };

  const handleAddPhase = () => {
    setPhases([
      ...phases,
      {
        name: `Giai đoạn ${phases.length + 1}`,
        description: "",
        tasks: [
          {
            title: "Đầu việc 1",
            description: "",
            defaultDepartment: "PM Viettel",
            requiresApproval: false,
          },
        ],
      },
    ]);
  };

  const handleRemovePhase = (index: number) => {
    if (phases.length <= 1) return;
    setPhases(phases.filter((_, i) => i !== index));
  };

  const handlePhaseChange = (index: number, field: "name" | "description", value: string) => {
    const next = [...phases];
    next[index][field] = value;
    setPhases(next);
  };

  const handleAddTask = (phaseIndex: number) => {
    const next = [...phases];
    next[phaseIndex].tasks.push({
      title: "",
      description: "",
      defaultDepartment: "PM Viettel",
      requiresApproval: false,
    });
    setPhases(next);
  };

  const handleRemoveTask = (phaseIndex: number, taskIndex: number) => {
    const next = [...phases];
    next[phaseIndex].tasks = next[phaseIndex].tasks.filter((_, i) => i !== taskIndex);
    setPhases(next);
  };

  const handleTaskChange = (
    phaseIndex: number,
    taskIndex: number,
    field: "title" | "description" | "defaultDepartment" | "requiresApproval",
    value: any,
  ) => {
    const next = [...phases];
    (next[phaseIndex].tasks[taskIndex] as any)[field] = value;
    setPhases(next);
  };

  const movePhase = (index: number, dir: "up" | "down") => {
    if ((dir === "up" && index === 0) || (dir === "down" && index === phases.length - 1)) return;
    const target = dir === "up" ? index - 1 : index + 1;
    const next = [...phases];
    const temp = next[index];
    next[index] = next[target];
    next[target] = temp;
    setPhases(next);
  };

  return (
    <Card className="max-w-4xl">
      <div className="mb-6 flex items-center justify-between border-b border-gray-3 pb-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-viettel-red/10 text-viettel-red">
            <Workflow className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-ink">{title}</h1>
            <p className="text-xs text-gray-1">
              Định nghĩa các giai đoạn và danh sách công việc mẫu để tự động nhân bản khi tạo dự án mới.
            </p>
          </div>
        </div>
      </div>

      {/* File Upload / Auto-generate Section inside Form */}
      <div className="mb-6 rounded-xl border border-gray-3 bg-surface/50 p-4">
        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-bold text-ink">
              <FileSpreadsheet className="h-4 w-4 text-viettel-red" />
              <span>Tạo nhanh từ File Kế hoạch / Phụ lục công việc (.docx)</span>
            </div>
            {fileName && (
              <span className="rounded bg-gray-3/70 px-2 py-0.5 text-[11px] font-medium text-gray-1">
                File: {fileName}
              </span>
            )}
          </div>

          <p className="text-xs text-gray-1">
            Hỗ trợ tải lên file Word bảng kế hoạch chi tiết công việc (theo mẫu chuẩn như file <code>PL II_Noi dung cong viec trien khai du an.docx</code>). Hệ thống sẽ tự động bóc tách các Giai đoạn (I, II, III...) và Đầu việc vào form bên dưới.
          </p>

          <div className="flex flex-wrap items-center gap-2.5 pt-1">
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
              disabled={isParsing}
              className="text-xs bg-white hover:bg-surface border-gray-3 text-ink font-semibold"
            >
              {isParsing ? (
                <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" />
              ) : (
                <UploadCloud className="h-3.5 w-3.5 mr-1.5 text-viettel-red" />
              )}
              <span>Tải file Word (.docx)</span>
            </Button>

            <Button
              type="button"
              variant="secondary"
              onClick={handleLoadSamplePl2}
              disabled={isParsing}
              className="text-xs bg-white hover:bg-surface border-viettel-red/30 text-viettel-red font-semibold"
            >
              {isParsing ? (
                <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" />
              ) : (
                <FileText className="h-3.5 w-3.5 mr-1.5" />
              )}
              <span>Dùng file mẫu Phụ lục II có sẵn</span>
            </Button>
          </div>

          {isParsing && (
            <div className="mt-1 flex items-center gap-2 rounded-lg bg-white p-2.5 text-xs text-viettel-red font-semibold animate-pulse border border-viettel-red/20 shadow-2xs">
              <Loader2 className="h-4 w-4 animate-spin shrink-0" />
              <span>Đang đọc cấu trúc bảng và tự động bóc tách các giai đoạn & đầu việc...</span>
            </div>
          )}

          {parseError && (
            <div className="mt-1 flex items-center gap-2 rounded-lg bg-red-50 p-2.5 text-xs text-red-700 border border-red-200">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{parseError}</span>
            </div>
          )}

          {parseSuccessMessage && (
            <div className="mt-1 flex items-center gap-2 rounded-lg bg-emerald-50 p-2.5 text-xs text-emerald-800 border border-emerald-200">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
              <span>{parseSuccessMessage}</span>
            </div>
          )}
        </div>
      </div>

      <form action={formAction} className="flex flex-col gap-6">
        {/* Hidden structure payload */}
        <input type="hidden" name="structure" value={JSON.stringify(phases)} />

        {/* Basic Info */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <label className="flex flex-col gap-1 text-sm font-semibold text-ink sm:col-span-2">
            Tên mẫu quy trình <span className="text-viettel-red">*</span>
            <input
              name="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              placeholder="VD: Quy trình Triển khai Phần mềm CNTT (5 giai đoạn)"
              className="rounded-lg border border-gray-3 px-3 py-2 text-sm text-ink outline-none transition-colors focus:border-viettel-red"
            />
          </label>

          <label className="flex flex-col gap-1 text-sm font-semibold text-ink sm:col-span-2">
            Mô tả quy trình
            <textarea
              name="description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={2}
              placeholder="Mô tả tóm tắt phạm vi, đối tượng áp dụng của mẫu quy trình này..."
              className="rounded-lg border border-gray-3 px-3 py-2 text-sm text-ink outline-none transition-colors focus:border-viettel-red"
            />
          </label>

          <label className="flex items-center gap-2 text-sm font-medium text-ink sm:col-span-2">
            <input
              type="checkbox"
              name="isDefault"
              checked={isDefault}
              onChange={(e) => setIsDefault(e.target.checked)}
              className="h-4 w-4 rounded border-gray-3 text-viettel-red focus:ring-viettel-red"
            />
            <span>Đặt làm mẫu quy trình mặc định khi tạo dự án mới</span>
          </label>
        </div>

        {/* Phase and Task Builder */}
        <div className="flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-bold text-ink">
              <Layers className="h-4 w-4 text-viettel-red" />
              <span>Cấu trúc Giai đoạn & Đầu việc ({phases.length} giai đoạn)</span>
            </div>
            <Button
              type="button"
              variant="secondary"
              onClick={handleAddPhase}
              className="flex items-center gap-1.5 text-xs"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Thêm giai đoạn</span>
            </Button>
          </div>

          <div className="flex flex-col gap-4">
            {phases.map((phase, pIdx) => (
              <div
                key={pIdx}
                className="flex flex-col gap-3 rounded-xl border border-gray-3/80 bg-surface/40 p-4 transition-all shadow-2xs"
              >
                {/* Phase Header */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-3/60 pb-3">
                  <div className="flex flex-1 items-center gap-2">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-viettel-red text-xs font-bold text-white shadow-xs">
                      {pIdx + 1}
                    </span>
                    <input
                      value={phase.name}
                      onChange={(e) => handlePhaseChange(pIdx, "name", e.target.value)}
                      placeholder="Tên giai đoạn..."
                      required
                      className="flex-1 rounded-md border border-gray-3 bg-white px-2.5 py-1 text-sm font-bold text-ink outline-none focus:border-viettel-red"
                    />
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => movePhase(pIdx, "up")}
                      disabled={pIdx === 0}
                      className="rounded p-1 text-gray-1 hover:bg-gray-3/60 disabled:opacity-30"
                      title="Di chuyển lên"
                    >
                      <ChevronUp className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => movePhase(pIdx, "down")}
                      disabled={pIdx === phases.length - 1}
                      className="rounded p-1 text-gray-1 hover:bg-gray-3/60 disabled:opacity-30"
                      title="Di chuyển xuống"
                    >
                      <ChevronDown className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRemovePhase(pIdx)}
                      disabled={phases.length <= 1}
                      className="rounded p-1 text-gray-1 hover:bg-viettel-red/10 hover:text-viettel-red disabled:opacity-30"
                      title="Xoá giai đoạn"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                {/* Tasks inside phase */}
                <div className="flex flex-col gap-2.5 pl-2 sm:pl-8">
                  <div className="text-[11px] font-bold text-gray-1 uppercase tracking-wider">
                    Danh sách đầu việc mẫu ({phase.tasks.length})
                  </div>

                  {phase.tasks.map((task, tIdx) => (
                    <div
                      key={tIdx}
                      className="flex flex-col gap-2 rounded-lg border border-gray-3/60 bg-white p-2.5 shadow-2xs sm:flex-row sm:items-center"
                    >
                      <span className="text-xs font-semibold text-gray-2">{tIdx + 1}.</span>
                      <input
                        value={task.title}
                        onChange={(e) =>
                          handleTaskChange(pIdx, tIdx, "title", e.target.value)
                        }
                        placeholder="Tiêu đề đầu việc..."
                        required
                        className="flex-1 rounded border border-gray-3/60 px-2 py-1 text-xs text-ink outline-none focus:border-viettel-red"
                      />

                      {/* Department Select */}
                      <select
                        value={task.defaultDepartment}
                        onChange={(e) =>
                          handleTaskChange(pIdx, tIdx, "defaultDepartment", e.target.value)
                        }
                        className="rounded border border-gray-3/60 bg-white px-2 py-1 text-xs text-ink outline-none focus:border-viettel-red"
                      >
                        {DEPARTMENTS.map((dept) => (
                          <option key={dept} value={dept}>
                            {dept}
                          </option>
                        ))}
                      </select>

                      {/* Requires approval checkbox */}
                      <label className="flex items-center gap-1.5 whitespace-nowrap text-xs text-gray-1" title="Cần phê duyệt">
                        <input
                          type="checkbox"
                          checked={task.requiresApproval}
                          onChange={(e) =>
                            handleTaskChange(pIdx, tIdx, "requiresApproval", e.target.checked)
                          }
                          className="h-3.5 w-3.5 rounded border-gray-3 text-viettel-red focus:ring-viettel-red"
                        />
                        <span>Cần duyệt</span>
                      </label>

                      <button
                        type="button"
                        onClick={() => handleRemoveTask(pIdx, tIdx)}
                        disabled={phase.tasks.length <= 1}
                        className="rounded p-1 text-gray-2 hover:bg-viettel-red/10 hover:text-viettel-red disabled:opacity-30"
                        title="Xoá task"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}

                  <button
                    type="button"
                    onClick={() => handleAddTask(pIdx)}
                    className="flex w-fit items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-viettel-red hover:bg-viettel-red/10 transition-colors"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Thêm đầu việc trong giai đoạn này</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {state.error && (
          <div className="rounded-lg bg-viettel-red/10 p-3 text-xs font-medium text-viettel-red">
            {state.error}
          </div>
        )}

        <div className="flex items-center gap-3 border-t border-gray-3 pt-4">
          <Button type="submit" disabled={pending || isParsing}>
            {pending ? "Đang lưu..." : "Lưu mẫu quy trình"}
          </Button>
          <Link
            href="/project-templates"
            className="text-sm font-medium text-gray-1 hover:text-ink hover:underline"
          >
            Huỷ
          </Link>
        </div>
      </form>
    </Card>
  );
}
