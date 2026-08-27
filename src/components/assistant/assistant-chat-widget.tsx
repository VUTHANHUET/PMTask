"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import {
  Sparkles,
  X,
  Send,
  Loader2,
  Trash2,
  Bot,
  User,
  FileSpreadsheet,
  FileText,
  FolderArchive,
  ExternalLink,
  Download,
  Maximize2,
  Minimize2,
} from "lucide-react";
import { cn } from "@/lib/utils/cn";

interface Message {
  id: string;
  role: "user" | "model";
  content: string;
  timestamp: string;
}

const QUICK_PROMPTS = [
  "📊 Tiến độ các dự án hiện tại thế nào?",
  "📥 Export tiến độ dự án DB Firewall",
  "🏢 Thống kê đầu việc của phòng ban BO ATTT",
  "⚠️ Dự án nào đang có công việc bị trễ hạn?",
  "📁 Cho tôi danh sách mẫu biểu trong thư viện",
];

function formatTime(isoStr: string) {
  try {
    const d = new Date(isoStr);
    return `${d.getHours().toString().padStart(2, "0")}:${d.getMinutes().toString().padStart(2, "0")}`;
  } catch {
    return "";
  }
}

/**
 * Action Button Component: Thực thi các lệnh do AI trả về
 */
function ActionButton({ actionStr }: { actionStr: string }) {
  const [downloading, setDownloading] = useState(false);

  // Parse [ACTION:TYPE|k1=v1|k2=v2]
  const clean = actionStr.replace(/^\[ACTION:/, "").replace(/\]$/, "");
  const parts = clean.split("|");
  const actionType = parts[0];
  const params: Record<string, string> = {};

  for (let i = 1; i < parts.length; i++) {
    const [k, v] = parts[i].split("=");
    if (k && v) params[k] = v;
  }

  const handleExportExcel = () => {
    if (!params.projectId) return;
    window.location.href = `/api/projects/${params.projectId}/export`;
  };

  const handleGenerateDoc = async () => {
    if (!params.projectId || !params.taskId) return;
    setDownloading(true);
    try {
      const template = params.template || "bien-ban-nghiem-thu";
      const format = params.format || "docx";
      const url = `/api/projects/${params.projectId}/tasks/${params.taskId}/generate-pdf?template=${template}&format=${format}`;

      const res = await fetch(url);
      if (!res.ok) throw new Error("Lỗi khi tạo văn bản");

      const blob = await res.blob();
      const disposition = res.headers.get("Content-Disposition");
      let filename = `Van_ban.${format}`;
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
      alert(err.message || "Lỗi tạo file văn bản");
    } finally {
      setDownloading(false);
    }
  };

  const handleDownloadTemplate = async () => {
    if (!params.templateId) return;
    setDownloading(true);
    try {
      const res = await fetch(`/api/templates/${params.templateId}/download`);
      if (!res.ok) throw new Error("Lỗi lấy link tải file");
      const data = await res.json();
      if (data.downloadUrl) {
        window.open(data.downloadUrl, "_blank");
      }
    } catch (err: any) {
      alert(err.message || "Lỗi tải file mẫu biểu");
    } finally {
      setDownloading(false);
    }
  };

  if (actionType === "EXPORT_EXCEL") {
    return (
      <div className="my-2">
        <button
          type="button"
          onClick={handleExportExcel}
          className="flex w-full items-center justify-between gap-2 rounded-xl border border-emerald-600/30 bg-emerald-50 px-3.5 py-2.5 text-xs font-bold text-emerald-800 shadow-xs transition-all hover:bg-emerald-100 hover:shadow-sm active:scale-98"
        >
          <div className="flex items-center gap-2">
            <FileSpreadsheet className="h-4 w-4 text-emerald-600 shrink-0" />
            <span>Tải file Excel tiến độ: {params.projectName || "Dự án"}</span>
          </div>
          <Download className="h-4 w-4 text-emerald-700 shrink-0" />
        </button>
      </div>
    );
  }

  if (actionType === "GENERATE_DOC") {
    return (
      <div className="my-2">
        <button
          type="button"
          onClick={handleGenerateDoc}
          disabled={downloading}
          className="flex w-full items-center justify-between gap-2 rounded-xl border border-viettel-red/30 bg-viettel-red/5 px-3.5 py-2.5 text-xs font-bold text-viettel-red shadow-xs transition-all hover:bg-viettel-red/10 hover:shadow-sm active:scale-98 disabled:opacity-50"
        >
          <div className="flex items-center gap-2">
            {downloading ? (
              <Loader2 className="h-4 w-4 animate-spin text-viettel-red shrink-0" />
            ) : (
              <FileText className="h-4 w-4 text-viettel-red shrink-0" />
            )}
            <span>{params.title || `Tạo văn bản AI (${(params.format || "docx").toUpperCase()})`}</span>
          </div>
          <Download className="h-4 w-4 text-viettel-red shrink-0" />
        </button>
      </div>
    );
  }

  if (actionType === "DOWNLOAD_TEMPLATE") {
    return (
      <div className="my-2">
        <button
          type="button"
          onClick={handleDownloadTemplate}
          disabled={downloading}
          className="flex w-full items-center justify-between gap-2 rounded-xl border border-blue-500/30 bg-blue-50 px-3.5 py-2.5 text-xs font-bold text-blue-800 shadow-xs transition-all hover:bg-blue-100 hover:shadow-sm active:scale-98 disabled:opacity-50"
        >
          <div className="flex items-center gap-2">
            {downloading ? (
              <Loader2 className="h-4 w-4 animate-spin text-blue-600 shrink-0" />
            ) : (
              <FolderArchive className="h-4 w-4 text-blue-600 shrink-0" />
            )}
            <span>{params.title || "Tải mẫu biểu"}</span>
          </div>
          <Download className="h-4 w-4 text-blue-700 shrink-0" />
        </button>
      </div>
    );
  }

  if (actionType === "NAVIGATE" && params.url) {
    return (
      <div className="my-2">
        <Link
          href={params.url}
          className="flex w-full items-center justify-between gap-2 rounded-xl border border-gray-3 bg-surface px-3.5 py-2.5 text-xs font-bold text-ink shadow-xs transition-all hover:border-viettel-red hover:text-viettel-red hover:shadow-sm active:scale-98"
        >
          <span>{params.title || "Xem chi tiết"}</span>
          <ExternalLink className="h-4 w-4 text-gray-1 shrink-0" />
        </Link>
      </div>
    );
  }

  return null;
}

/**
 * Chuẩn hóa bảng Markdown: Khắc phục trường hợp AI nối các dòng bảng trên 1 dòng đơn hoặc quên header separator
 */
function normalizeMarkdownTables(text: string): string {
  // 1. Tách các điểm nối giữa 2 dòng bảng '| |' hoặc '||' thành '|\n|'
  let result = text
    .replace(/\|\s*\|\s*/g, "|\n|")
    .replace(/\|\|/g, "|\n|");

  // 2. Tự động kiểm tra và chèn dòng phân cách header |---|---|... nếu bảng thiếu
  const lines = result.split("\n");
  const newLines: string[] = [];
  let inTable = false;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    const isTableRow =
      line.startsWith("|") && line.endsWith("|") && line.split("|").length >= 3;

    if (isTableRow) {
      if (!inTable) {
        inTable = true;
        newLines.push(line);

        const nextLine = (lines[i + 1] || "").trim();
        const nextIsSeparator =
          nextLine.startsWith("|") && nextLine.includes("---");

        if (!nextIsSeparator) {
          const colCount = line.split("|").length - 2;
          const sep = "|" + Array(colCount).fill("---").join("|") + "|";
          newLines.push(sep);
        }
      } else {
        newLines.push(line);
      }
    } else {
      inTable = false;
      newLines.push(lines[i]);
    }
  }

  return newLines.join("\n");
}

/**
 * Message Content Renderer sử dụng ReactMarkdown + RemarkGFM để render hoàn hảo bảng biểu, headings, list, hr, blockquotes
 */
function FormattedMessage({ content }: { content: string }) {
  // 1. Chuẩn hóa bảng biểu Markdown
  let cleanedContent = normalizeMarkdownTables(content);

  // 2. Gỡ bỏ dấu gạch đầu dòng / số thứ tự đứng ngay trước [ACTION:...]
  cleanedContent = cleanedContent
    .replace(/(?:^|\n)\s*[-*+•]\s*(\[ACTION:[A-Z_]+.*?\])/g, "\n\n$1\n\n")
    .replace(/(?:^|\n)\s*\d+\.\s*(\[ACTION:[A-Z_]+.*?\])/g, "\n\n$1\n\n");

  // 3. Gỡ bỏ các dòng chỉ chứa dấu gạch đầu dòng trống
  cleanedContent = cleanedContent.replace(/(?:^|\n)\s*[-*+•]\s*(?=\n|$)/g, "\n");

  // Tách các khối Action Tags để render riêng
  const actionRegex = /\[ACTION:[A-Z_]+.*?\]/g;
  const hasActions = actionRegex.test(cleanedContent);

  if (!hasActions) {
    return <MarkdownBody content={cleanedContent} />;
  }

  // Chia content thành text thông thường và Action tags
  const segments: Array<{ type: "text" | "action"; value: string }> = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  const regex = /\[ACTION:[A-Z_]+.*?\]/g;

  while ((match = regex.exec(cleanedContent)) !== null) {
    if (match.index > lastIndex) {
      const textChunk = cleanedContent.substring(lastIndex, match.index).trim();
      if (textChunk) {
        segments.push({ type: "text", value: textChunk });
      }
    }
    segments.push({ type: "action", value: match[0] });
    lastIndex = regex.lastIndex;
  }

  if (lastIndex < cleanedContent.length) {
    const textChunk = cleanedContent.substring(lastIndex).trim();
    if (textChunk) {
      segments.push({ type: "text", value: textChunk });
    }
  }

  return (
    <div className="flex flex-col gap-1.5">
      {segments.map((seg, idx) =>
        seg.type === "action" ? (
          <ActionButton key={idx} actionStr={seg.value} />
        ) : (
          <MarkdownBody key={idx} content={seg.value} />
        ),
      )}
    </div>
  );
}

function MarkdownBody({ content }: { content: string }) {
  return (
    <div className="prose prose-xs max-w-none text-xs text-ink leading-relaxed">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          h1: ({ node, ...props }) => (
            <h1 className="text-base font-bold text-viettel-red mt-2.5 mb-1.5 border-b border-gray-3/60 pb-1" {...props} />
          ),
          h2: ({ node, ...props }) => (
            <h2 className="text-sm font-bold text-viettel-red mt-2.5 mb-1 border-b border-gray-3/60 pb-0.5" {...props} />
          ),
          h3: ({ node, ...props }) => (
            <h3 className="text-xs font-bold text-ink mt-2 mb-1" {...props} />
          ),
          h4: ({ node, ...props }) => (
            <h4 className="text-xs font-bold text-gray-1 mt-1.5 mb-0.5" {...props} />
          ),
          p: ({ node, ...props }) => (
            <p className="my-1 leading-normal" {...props} />
          ),
          ul: ({ node, ...props }) => (
            <ul className="my-1.5 pl-4 list-disc space-y-0.5" {...props} />
          ),
          ol: ({ node, ...props }) => (
            <ol className="my-1.5 pl-4 list-decimal space-y-0.5" {...props} />
          ),
          li: ({ node, children, ...props }) => {
            if (!children || (typeof children === "string" && !children.trim())) return null;
            return <li className="leading-normal pl-0.5" {...props}>{children}</li>;
          },
          blockquote: ({ node, ...props }) => (
            <blockquote className="my-2 border-l-2 border-viettel-red bg-surface/80 px-2.5 py-1 text-gray-1 italic rounded-r" {...props} />
          ),
          hr: () => <hr className="my-2.5 border-gray-3/80" />,
          table: ({ node, ...props }) => (
            <div className="my-2.5 max-w-full overflow-x-auto rounded-xl border border-gray-3 shadow-2xs">
              <table className="w-full min-w-[380px] border-collapse text-[11px]" {...props} />
            </div>
          ),
          thead: ({ node, ...props }) => (
            <thead className="bg-surface font-bold text-ink" {...props} />
          ),
          th: ({ node, ...props }) => (
            <th className="whitespace-nowrap border-b border-gray-3 border-r border-gray-3/50 px-2.5 py-2 text-left text-[11px] font-bold text-ink last:border-r-0" {...props} />
          ),
          tbody: ({ node, ...props }) => (
            <tbody className="divide-y divide-gray-3/40 bg-white" {...props} />
          ),
          tr: ({ node, ...props }) => (
            <tr className="hover:bg-surface/50 transition-colors" {...props} />
          ),
          td: ({ node, ...props }) => (
            <td className="border-b border-gray-3/40 border-r border-gray-3/40 px-2.5 py-1.5 align-middle leading-snug text-ink last:border-r-0" {...props} />
          ),
          pre: ({ node, ...props }) => (
            <pre className="my-2 overflow-x-auto rounded-lg border border-gray-3 bg-surface p-2.5 font-mono text-[11px] text-ink" {...props} />
          ),
          code: ({ node, ...props }: any) => (
            <code className="font-mono text-ink text-[11px]" {...props} />
          ),
          strong: ({ node, ...props }) => (
            <strong className="font-bold text-ink" {...props} />
          ),
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}

export function AssistantChatWidget() {
  const [isOpen, setIsOpen] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "welcome",
      role: "model",
      content:
        "Xin chào! Tôi là **Trợ lý AI PMTask** nắm toàn bộ dữ liệu dự án thời gian thực.\nBạn có thể hỏi tôi về tiến độ, việc của từng phòng ban, hoặc ra lệnh trực tiếp như: `Export tiến độ dự án DB Firewall`, `Tạo biên bản nghiệm thu`...",
      timestamp: new Date().toISOString(),
    },
  ]);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    if (isOpen) {
      scrollToBottom();
      setTimeout(() => inputRef.current?.focus(), 150);
    }
  }, [isOpen, messages]);

  const handleSendMessage = async (textToSend?: string) => {
    const query = (textToSend || input).trim();
    if (!query || loading) return;

    const userMsg: Message = {
      id: crypto.randomUUID(),
      role: "user",
      content: query,
      timestamp: new Date().toISOString(),
    };

    const newHistory = [...messages, userMsg];
    setMessages(newHistory);
    setInput("");
    setLoading(true);

    try {
      const res = await fetch("/api/assistant/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: newHistory.map((m) => ({ role: m.role, content: m.content })),
        }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => null);
        throw new Error(data?.error || `Lỗi server: ${res.status}`);
      }

      const data = await res.json();
      const modelMsg: Message = {
        id: crypto.randomUUID(),
        role: "model",
        content: data.reply || "Không nhận được phản hồi từ trợ lý.",
        timestamp: new Date().toISOString(),
      };
      setMessages([...newHistory, modelMsg]);
    } catch (err: any) {
      const errorMsg: Message = {
        id: crypto.randomUUID(),
        role: "model",
        content: `❌ ${err.message || "Đã xảy ra lỗi khi kết nối với trợ lý AI."}`,
        timestamp: new Date().toISOString(),
      };
      setMessages([...newHistory, errorMsg]);
    } finally {
      setLoading(false);
    }
  };

  const handleClearChat = () => {
    setMessages([
      {
        id: "welcome",
        role: "model",
        content:
          "Đã làm mới cuộc trò chuyện. Tôi có thể hỗ trợ gì cho bạn về tiến độ hoặc thực thi các tác vụ?",
        timestamp: new Date().toISOString(),
      },
    ]);
  };

  return (
    <>
      {/* Floating Trigger Button */}
      {!isOpen && (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          className="fixed bottom-6 right-6 z-50 flex items-center gap-2 rounded-full bg-gradient-to-r from-viettel-red to-red-600 px-4 py-3 text-sm font-bold text-white shadow-xl transition-transform hover:scale-105 active:scale-95"
          title="Mở Trợ lý AI PMTask"
        >
          <Sparkles className="h-5 w-5 animate-pulse" />
          <span>Trợ lý AI</span>
          <span className="flex h-2 w-2 rounded-full bg-emerald-400" />
        </button>
      )}

      {/* Chat Window */}
      {isOpen && (
        <div
          className={cn(
            "fixed bottom-6 right-6 z-50 flex flex-col overflow-hidden rounded-2xl border border-gray-3 bg-white shadow-2xl transition-all",
            isExpanded
              ? "h-[85vh] w-[90vw] max-w-4xl sm:h-[780px]"
              : "h-[580px] w-[94vw] sm:w-[500px]",
          )}
        >
          {/* Header */}
          <div className="flex items-center justify-between bg-gradient-to-r from-viettel-red to-red-600 px-4 py-3 text-white">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/20">
                <Bot className="h-5 w-5 text-white" />
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <h3 className="text-sm font-bold leading-tight">Trợ lý AI PMTask</h3>
                  <span className="flex h-2 w-2 rounded-full bg-emerald-400" />
                </div>
                <p className="text-[10px] text-white/80">Nắm trọn dữ liệu dự án & Thực thi tác vụ</p>
              </div>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={handleClearChat}
                className="rounded p-1.5 text-white/80 hover:bg-white/10 hover:text-white"
                title="Xoá lịch sử hội thoại"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setIsExpanded(!isExpanded)}
                className="hidden rounded p-1.5 text-white/80 hover:bg-white/10 hover:text-white sm:block"
                title={isExpanded ? "Thu nhỏ" : "Mở rộng"}
              >
                {isExpanded ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
              </button>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="rounded p-1.5 text-white/80 hover:bg-white/10 hover:text-white"
                title="Đóng"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Messages Container */}
          <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-3.5 bg-surface/30">
            {messages.map((msg) => {
              const isUser = msg.role === "user";
              return (
                <div
                  key={msg.id}
                  className={cn("flex flex-col gap-1 max-w-[95%]", isUser ? "self-end items-end" : "self-start items-start")}
                >
                  <div
                    className={cn(
                      "rounded-2xl px-4 py-3 text-xs shadow-2xs",
                      isUser
                        ? "bg-viettel-red text-white rounded-br-xs"
                        : "bg-white border border-gray-3 text-ink rounded-bl-xs w-full overflow-hidden",
                    )}
                  >
                    {isUser ? (
                      <p className="whitespace-pre-wrap font-medium">{msg.content}</p>
                    ) : (
                      <FormattedMessage content={msg.content} />
                    )}
                  </div>
                  <span className="text-[10px] text-gray-2 px-1">
                    {formatTime(msg.timestamp)}
                  </span>
                </div>
              );
            })}

            {loading && (
              <div className="self-start flex items-center gap-2 rounded-2xl border border-gray-3 bg-white px-3.5 py-2.5 text-xs text-gray-1 shadow-2xs">
                <Loader2 className="h-3.5 w-3.5 animate-spin text-viettel-red" />
                <span>Trợ lý đang phân tích dữ liệu & thực thi...</span>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Quick Prompts (visible when only 1-2 messages) */}
          {messages.length <= 2 && (
            <div className="border-t border-gray-3/60 bg-white px-3 py-2">
              <div className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-gray-2">
                Gợi ý lệnh và câu hỏi nhanh
              </div>
              <div className="flex flex-wrap gap-1.5">
                {QUICK_PROMPTS.map((prompt, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => handleSendMessage(prompt)}
                    className="rounded-full border border-gray-3 bg-surface px-2.5 py-1 text-[11px] text-ink hover:border-viettel-red hover:text-viettel-red transition-colors"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Input Footer */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSendMessage();
            }}
            className="flex items-center gap-2 border-t border-gray-3 bg-white p-3"
          >
            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Hỏi bất kỳ thông tin gì hoặc ra lệnh (vd: Export tiến độ...)"
              disabled={loading}
              className="flex-1 rounded-xl border border-gray-3 bg-surface/50 px-3.5 py-2 text-xs text-ink outline-none transition-colors focus:border-viettel-red focus:bg-white"
            />
            <button
              type="submit"
              disabled={!input.trim() || loading}
              className="flex h-9 w-9 items-center justify-center rounded-xl bg-viettel-red text-white transition-opacity hover:bg-viettel-red-dark disabled:opacity-40 shrink-0"
              title="Gửi tin nhắn"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </div>
      )}
    </>
  );
}
