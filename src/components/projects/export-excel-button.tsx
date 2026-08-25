"use client";

import { Download } from "lucide-react";
import { useState } from "react";

/**
 * Nút tải báo cáo tiến độ dưới dạng Excel.
 * Gọi GET /api/projects/[projectId]/export rồi trigger download trên trình duyệt.
 */
export function ExportExcelButton({ projectId }: { projectId: string }) {
  const [loading, setLoading] = useState(false);

  async function handleExport() {
    setLoading(true);
    try {
      const res = await fetch(`/api/projects/${projectId}/export`);
      if (!res.ok) throw new Error("Export failed");

      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;

      // Extract filename from Content-Disposition header if available
      const cd = res.headers.get("Content-Disposition");
      const match = cd?.match(/filename\*?=(?:UTF-8'')?(.+)/i);
      a.download = match ? decodeURIComponent(match[1]) : "bao-cao-tien-do.xlsx";

      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch {
      alert("Không thể xuất file. Vui lòng thử lại.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <button
      onClick={handleExport}
      disabled={loading}
      className="flex items-center gap-1.5 rounded-md border border-gray-3 px-3 py-1.5 text-xs font-medium text-gray-1 transition-colors hover:border-viettel-red hover:text-viettel-red disabled:opacity-50"
    >
      <Download className="h-3.5 w-3.5" />
      {loading ? "Đang xuất…" : "Xuất Excel"}
    </button>
  );
}
