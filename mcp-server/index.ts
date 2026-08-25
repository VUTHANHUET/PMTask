import type { SupabaseClient } from "@supabase/supabase-js";
import { isSecurityRestrictedQuery } from "./security/sanitize";
import { getProjectsSummary, getProjectDetail } from "./tools/projects";
import { getTasksByFilter, searchDatabase } from "./tools/tasks";
import { getDashboardKpis } from "./tools/dashboard";
import { getDocumentTemplates, getWorkflowProjectTemplates } from "./tools/templates";

/**
 * Danh sách khai báo Tools theo chuẩn Model Context Protocol (MCP) & Google GenAI Function Declarations.
 */
export const MCP_TOOL_DECLARATIONS = [
  {
    name: "get_projects_summary",
    description: "Lấy danh sách tóm tắt toàn bộ các dự án, tiến độ hoàn thành %, số lượng đầu việc, đối tác và thời gian bắt đầu/kết thúc.",
    parameters: {
      type: "OBJECT",
      properties: {},
    },
  },
  {
    name: "get_project_detail",
    description: "Lấy chi tiết toàn diện của một dự án: danh sách 6 giai đoạn, từng đầu việc, phòng ban phụ trách, trạng thái hoàn thành, deadline và đầu mối liên hệ.",
    parameters: {
      type: "OBJECT",
      properties: {
        projectId: {
          type: "STRING",
          description: "ID của dự án (UUID) nếu có",
        },
        projectName: {
          type: "STRING",
          description: "Tên hoặc từ khoá tên của dự án (VD: 'DB Firewall', 'Anti DDos', 'OCS4.0')",
        },
      },
    },
  },
  {
    name: "get_tasks_by_filter",
    description: "Lọc và tìm kiếm danh sách đầu việc theo phòng ban, trạng thái, quá hạn, mức độ ưu tiên hoặc tên dự án.",
    parameters: {
      type: "OBJECT",
      properties: {
        department: {
          type: "STRING",
          description: "Tên phòng ban (VD: 'BO ATTT', 'PM Viettel', 'BO HT', 'Kỹ thuật tổng trạm', 'Đối tác', 'BO Ứng dụng'...)",
        },
        status: {
          type: "STRING",
          description: "Trạng thái task: 'not_started', 'in_progress', 'completed', 'pending_approval'",
        },
        isOverdue: {
          type: "BOOLEAN",
          description: "True nếu chỉ muốn lấy các đầu việc đang bị trễ hạn (overdue)",
        },
        priority: {
          type: "STRING",
          description: "Mức độ ưu tiên: 'low', 'medium', 'high', 'urgent'",
        },
        projectName: {
          type: "STRING",
          description: "Lọc theo tên dự án",
        },
      },
    },
  },
  {
    name: "get_dashboard_kpis",
    description: "Lấy số liệu thống kê tổng quan KPI của hệ thống: tổng số dự án, tổng công việc, số lượng công việc trễ hạn, phân bố công việc theo phòng ban và hạn hoàn thành 3 ngày tới.",
    parameters: {
      type: "OBJECT",
      properties: {},
    },
  },
  {
    name: "search_database",
    description: "Tìm kiếm toàn văn theo từ khoá trên tất cả các dự án và công việc trong hệ thống PMTask.",
    parameters: {
      type: "OBJECT",
      properties: {
        keyword: {
          type: "STRING",
          description: "Từ khoá cần tìm kiếm (tên dự án, đối tác, tên đầu việc, ghi chú...)",
        },
      },
      required: ["keyword"],
    },
  },
  {
    name: "get_document_templates",
    description: "Lấy danh sách các file biểu mẫu, phụ lục và văn bản mẫu đã upload trong Thư viện Mẫu biểu của đơn vị.",
    parameters: {
      type: "OBJECT",
      properties: {},
    },
  },
  {
    name: "get_workflow_templates",
    description: "Lấy danh sách các mẫu quy trình dự án chuẩn (Project Workflow Templates) có trong hệ thống.",
    parameters: {
      type: "OBJECT",
      properties: {},
    },
  },
];

/**
 * Dispatcher thực thi MCP Tool an toàn
 */
export async function executeMcpTool(
  toolName: string,
  args: any = {},
  supabase: SupabaseClient,
): Promise<any> {
  // Kiểm tra an toàn: nếu đối số có từ khoá tài khoản/mật khẩu -> từ chối
  if (typeof args === "object") {
    const stringified = JSON.stringify(args);
    if (isSecurityRestrictedQuery(stringified)) {
      return {
        error: "Truy vấn bị từ chối vì lý do an toàn thông tin: Không được phép truy xuất thông tin tài khoản hoặc mật khẩu.",
      };
    }
  }

  try {
    switch (toolName) {
      case "get_projects_summary":
        return await getProjectsSummary(supabase);

      case "get_project_detail":
        return await getProjectDetail(supabase, {
          projectId: args.projectId,
          projectName: args.projectName,
        });

      case "get_tasks_by_filter":
        return await getTasksByFilter(supabase, {
          department: args.department,
          status: args.status,
          isOverdue: args.isOverdue,
          priority: args.priority,
          projectName: args.projectName,
        });

      case "get_dashboard_kpis":
        return await getDashboardKpis(supabase);

      case "search_database":
        return await searchDatabase(supabase, args.keyword || "");

      case "get_document_templates":
        return await getDocumentTemplates(supabase);

      case "get_workflow_templates":
        return await getWorkflowProjectTemplates(supabase);

      default:
        return { error: `Tool ${toolName} không tồn tại trong MCP Server.` };
    }
  } catch (err: any) {
    console.error(`Lỗi thực thi MCP Tool [${toolName}]:`, err);
    return { error: `Lỗi xử lý tool ${toolName}: ${err?.message || String(err)}` };
  }
}
