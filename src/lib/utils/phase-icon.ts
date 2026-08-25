import {
  ClipboardList,
  CalendarRange,
  Wrench,
  Handshake,
  Zap,
  CheckCircle2,
  Layers,
  type LucideIcon,
} from "lucide-react";

/** Icon theo order_index của 6 giai đoạn chuẩn (docs/workflow-nghiep-vu.md) — giai đoạn tuỳ biến dùng icon mặc định. */
const PHASE_ICONS: Record<number, LucideIcon> = {
  1: ClipboardList, // Chuẩn bị điều kiện đảm bảo
  2: CalendarRange, // Lập kế hoạch
  3: Wrench, // Triển khai, tích hợp
  4: Handshake, // Bàn giao VHKT
  5: Zap, // Đổ tải thực tế
  6: CheckCircle2, // Đóng dự án
};

export function getPhaseIcon(orderIndex: number): LucideIcon {
  return PHASE_ICONS[orderIndex] ?? Layers;
}
