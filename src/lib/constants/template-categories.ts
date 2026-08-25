export const TEMPLATE_CATEGORIES = [
  "bien_ban_nghiem_thu",
  "to_trinh",
  "ban_giao",
  "bao_cao",
  "cr_mop",
  "phu_luc",
  "khac",
] as const;

export type TemplateCategory = (typeof TEMPLATE_CATEGORIES)[number];

export interface TemplateCategoryInfo {
  value: TemplateCategory;
  label: string;
  description: string;
}

export const TEMPLATE_CATEGORY_MAP: Record<TemplateCategory, TemplateCategoryInfo> = {
  bien_ban_nghiem_thu: {
    value: "bien_ban_nghiem_thu",
    label: "Biên bản nghiệm thu",
    description: "Mẫu TAM, TAT, nghiệm thu ATTT, hạ tầng, ứng dụng, giám sát",
  },
  to_trinh: {
    value: "to_trinh",
    label: "Tờ trình phê duyệt",
    description: "Tờ trình phê duyệt kế hoạch, thiết kế LLD, phân công đơn vị",
  },
  ban_giao: {
    value: "ban_giao",
    label: "Biên bản bàn giao",
    description: "Bàn giao thiết bị, vật tư, hiện trường, bàn giao TT VHKTTC",
  },
  bao_cao: {
    value: "bao_cao",
    label: "Báo cáo tiến độ",
    description: "Báo cáo định kỳ, báo cáo trạng thái, báo cáo đóng dự án",
  },
  cr_mop: {
    value: "cr_mop",
    label: "Change Request & MOP",
    description: "Mẫu Change Request (CR), MOP rollback, test script, check KPI",
  },
  phu_luc: {
    value: "phu_luc",
    label: "Phụ lục kỹ thuật",
    description: "Phụ lục đấu nối, danh mục vật tư, cấu hình thiết bị DCIM/NIMS",
  },
  khac: {
    value: "khac",
    label: "Biểu mẫu khác",
    description: "Quy trình, tài liệu hướng dẫn, mẫu biểu bổ trợ khác",
  },
};

export const TEMPLATE_CATEGORY_OPTIONS = Object.values(TEMPLATE_CATEGORY_MAP);
