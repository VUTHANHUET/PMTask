/**
 * Prompt templates cho các loại văn bản.
 * Mỗi template nhận context object và trả về prompt string cho AI.
 */

export interface DocumentContext {
  projectName: string;
  projectCode: string | null;
  partnerName: string | null;
  taskTitle: string;
  phaseName: string;
  department: string | null;
  assigneeName: string | null;
  deadline: string | null;
  plannedStart: string | null;
  contacts: { name: string; organization: string; info: string }[];
  currentDate: string;
  customTemplateName?: string | null;
  customTemplateDescription?: string | null;
  customTemplateFileName?: string | null;
}

export type DocumentTemplate =
  | "bien-ban-nghiem-thu"
  | "to-trinh-phe-duyet"
  | "bien-ban-ban-giao"
  | "bao-cao-tien-do"
  | "change-request";

export const TEMPLATE_LABELS: Record<DocumentTemplate, string> = {
  "bien-ban-nghiem-thu": "Biên bản nghiệm thu",
  "to-trinh-phe-duyet": "Tờ trình phê duyệt",
  "bien-ban-ban-giao": "Biên bản bàn giao",
  "bao-cao-tien-do": "Báo cáo tiến độ",
  "change-request": "Change Request (CR)",
};

export function buildPrompt(template: DocumentTemplate, ctx: DocumentContext): string {
  const customTemplateSection = ctx.customTemplateName
    ? `\nYÊU CẦU THEO MẪU BIỂU ĐƠN VỊ:
- Mẫu biểu chỉ định: ${ctx.customTemplateName}
- Tệp mẫu gốc: ${ctx.customTemplateFileName ?? "N/A"}
${ctx.customTemplateDescription ? `- Hướng dẫn/Mô tả mẫu biểu: ${ctx.customTemplateDescription}\n` : ""}`
    : "";

  const base = `Bạn là chuyên gia soạn thảo văn bản kỹ thuật viễn thông tại Viettel Networks.
Hãy soạn nội dung văn bản bằng tiếng Việt, format chuyên nghiệp, dùng cho dự án triển khai hạ tầng.

THÔNG TIN DỰ ÁN:
- Tên dự án: ${ctx.projectName}
- Mã dự án: ${ctx.projectCode ?? "N/A"}
- Đối tác: ${ctx.partnerName ?? "N/A"}
- Giai đoạn: ${ctx.phaseName}
- Đầu việc: ${ctx.taskTitle}
- Phòng ban: ${ctx.department ?? "N/A"}
- Người phụ trách: ${ctx.assigneeName ?? "N/A"}
- Ngày bắt đầu: ${ctx.plannedStart ?? "N/A"}
- Hạn hoàn thành: ${ctx.deadline ?? "N/A"}
- Đầu mối phối hợp: ${ctx.contacts.length > 0 ? ctx.contacts.map(c => `${c.name} (${c.organization}) - ${c.info}`).join("; ") : "N/A"}
- Ngày lập: ${ctx.currentDate}
${customTemplateSection}`;

  const templates: Record<DocumentTemplate, string> = {
    "bien-ban-nghiem-thu": `${base}

Hãy soạn BIÊN BẢN NGHIỆM THU (TAM - Temporary Acceptance Minutes) với cấu trúc:
1. TIÊU ĐỀ: BIÊN BẢN NGHIỆM THU
2. Căn cứ (hợp đồng, kế hoạch triển khai)
3. Thành phần tham dự (Bên A: Viettel Networks, Bên B: đối tác)
4. Nội dung nghiệm thu (phạm vi, hạng mục đã thực hiện)
5. Kết quả kiểm tra/test
6. Kết luận và đề xuất
7. Chữ ký các bên (placeholder)

Trả về nội dung hoàn chỉnh, mỗi section rõ ràng.`,

    "to-trinh-phe-duyet": `${base}

Hãy soạn TỜ TRÌNH PHÊ DUYỆT với cấu trúc:
1. TIÊU ĐỀ: TỜ TRÌNH (V/v: phê duyệt liên quan đến đầu việc)
2. Kính gửi: Ban lãnh đạo
3. Căn cứ
4. Nội dung đề xuất (mô tả chi tiết)
5. Kế hoạch thực hiện
6. Kinh phí dự kiến (nếu có)
7. Đề xuất phê duyệt
8. Người trình (placeholder)

Trả về nội dung hoàn chỉnh.`,

    "bien-ban-ban-giao": `${base}

Hãy soạn BIÊN BẢN BÀN GIAO với cấu trúc:
1. TIÊU ĐỀ: BIÊN BẢN BÀN GIAO
2. Căn cứ bàn giao
3. Bên giao / Bên nhận
4. Nội dung bàn giao (danh sách hạng mục, thiết bị, tài liệu)
5. Tình trạng hiện tại
6. Cam kết của các bên
7. Chữ ký (placeholder)

Trả về nội dung hoàn chỉnh.`,

    "bao-cao-tien-do": `${base}

Hãy soạn BÁO CÁO TIẾN ĐỘ DỰ ÁN với cấu trúc:
1. TIÊU ĐỀ: BÁO CÁO TIẾN ĐỘ
2. Tổng quan dự án
3. Tiến độ thực hiện (% hoàn thành, so sánh với kế hoạch)
4. Các hạng mục đã hoàn thành
5. Vướng mắc và rủi ro
6. Kế hoạch tuần/tháng tiếp theo
7. Kiến nghị

Trả về nội dung hoàn chỉnh.`,

    "change-request": `${base}

Hãy soạn CHANGE REQUEST (CR) với cấu trúc:
1. TIÊU ĐỀ: CHANGE REQUEST
2. Mã CR (tự tạo: CR-[mã dự án]-[ngày])
3. Mô tả thay đổi
4. Lý do thay đổi
5. Phạm vi ảnh hưởng
6. Kế hoạch thực hiện (MOP) bao gồm:
   - Test script
   - Rollback plan
   - KPI check
7. Đánh giá rủi ro
8. Phê duyệt (GNOC, CAB) — placeholder

Trả về nội dung hoàn chỉnh.`,
  };

  return templates[template];
}
