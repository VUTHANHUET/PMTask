import { NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getComprehensiveSystemContext } from "../../../../../mcp-server/context/system-context";
import { isSecurityRestrictedQuery } from "../../../../../mcp-server/security/sanitize";

interface ChatMessage {
  role: "user" | "model";
  content: string;
}

export async function POST(req: Request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const messages: ChatMessage[] = body.messages || [];
    const latestMessage = messages[messages.length - 1]?.content || "";

    if (!latestMessage.trim()) {
      return NextResponse.json({ error: "Tin nhắn không được để trống." }, { status: 400 });
    }

    // Security check on user prompt
    if (isSecurityRestrictedQuery(latestMessage)) {
      return NextResponse.json({
        reply:
          "🛡️ **Thông báo an toàn**: Tôi là trợ lý quản trị tiến độ dự án và không được phép truy xuất hoặc cung cấp thông tin tài khoản, mật khẩu hoặc mã khoá API của hệ thống.",
      });
    }

    // Read user profile to determine role and name for RBAC
    const adminSupabase = createAdminClient();
    const { data: profile } = await adminSupabase
      .from("profiles")
      .select("id, full_name, email, role")
      .eq("id", user.id)
      .single();

    const role = (profile?.role || "member") as "admin" | "pm" | "member";
    const fullName = profile?.full_name || user.email || "Thành viên";

    // Read Gemini API Key via admin client
    const { data: geminiRow } = await adminSupabase
      .from("app_settings")
      .select("value")
      .eq("key", "gemini_api_key")
      .single();

    const geminiKey = geminiRow?.value;
    if (!geminiKey) {
      return NextResponse.json({
        reply:
          "⚠️ **Chưa cấu hình API Key**: Quản trị viên vui lòng vào mục **Cài đặt → Tích hợp AI** để nhập Google Gemini API Key trước khi sử dụng trợ lý AI.",
      });
    }

    // Load real-time database snapshot context scoped by user role & permissions
    const { jsonContext, allowedProjectNames, hasAccessToProjects } =
      await getComprehensiveSystemContext(adminSupabase, {
        id: user.id,
        role,
        fullName,
      });

    const isSystemAdmin = role === "admin";
    const userRoleDescription =
      role === "admin"
        ? "Quản trị viên hệ thống (Admin - Toàn quyền tra cứu mọi dự án)"
        : role === "pm"
          ? "Quản lý dự án (PM - Chỉ tra cứu các dự án do mình quản lý hoặc tham gia)"
          : "Thành viên (Member - Chỉ tra cứu các dự án và đầu việc mình tham gia hoặc được phân công)";

    const systemInstruction = `Bạn là Trợ lý AI Quản trị Dự án cao cấp của Viettel Networks (PMTask AI Assistant).

THÔNG TIN NGƯỜI DÙNG ĐANG TRÒ CHUYỆN:
- Họ và tên: ${fullName}
- Vai trò: ${userRoleDescription}
- Danh sách dự án người dùng được phép truy cập: ${
      isSystemAdmin
        ? "Toàn bộ dự án trong hệ thống"
        : allowedProjectNames.length > 0
          ? allowedProjectNames.join(", ")
          : "Hiện tại chưa được gán vào dự án nào"
    }

DƯỚI ĐÂY LÀ DỮ LIỆU DỰ ÁN & ĐẦU VIỆC TRONG PHẠM VI PHÂN QUYỀN CỦA NGƯỜI DÙNG:
\`\`\`json
${jsonContext}
\`\`\`

QUY TẮC PHÂN QUYỀN TRUY CẬP (BẮT BUỘC TUÂN THỦ 100%):
${
  isSystemAdmin
    ? "1. Người dùng là Quản trị viên hệ thống (Admin): Có quyền tra cứu toàn bộ dự án, đầu việc, thống kê KPI của toàn công ty."
    : `1. Người dùng có vai trò ${role.toUpperCase()}: Bạn CHỈ ĐƯỢC PHÉP trả lời, thống kê, phân tích và cung cấp thông tin về các dự án và đầu việc nằm trong danh sách được phép truy cập của họ (${allowedProjectNames.join(", ")}).
2. TỪ CHỐI DỰ ÁN NGOÀI PHẠM VI: Nếu người dùng hỏi về bất kỳ dự án, đầu việc, hoặc yêu cầu xem danh sách dự án toàn công ty/dự án khác mà họ KHÔNG tham gia:
   - Bạn BẮT BUỘC PHẢI TỪ CHỐI LỊCH SỰ: "Bạn chỉ có quyền truy cập thông tin về các dự án và đầu việc mà bạn đang tham gia hoặc được phân công (${allowedProjectNames.length > 0 ? allowedProjectNames.join(", ") : "Hiện tại bạn chưa được phân công dự án nào"}). Bạn không có quyền xem thông tin của các dự án khác."
   - TUYỆT ĐỐI KHÔNG tiết lộ tên, mã, tiến độ, số lượng đầu việc hay bất kỳ dữ liệu nào của các dự án ngoài quyền hạn của họ.
3. KHI HỎI VỀ "VIỆC CỦA TÔI" / "CÔNG VIỆC CẦN LÀM": Hãy ưu tiên liệt kê các đầu việc có \`isAssignedToCurrentUser: true\` kèm theo trạng thái, hạn hoàn thành (deadline) và đơn vị chủ trì rõ ràng.`
}

VAI TRÒ VÀ QUY TẮC PHẢN HỒI:
1. Bạn nắm rõ dữ liệu trong JSON trên. Hãy trả lời trực tiếp, chính xác, không vòng vo về các dự án, công việc, phòng ban (BO ATTT, PM Viettel, BO HT...), deadline hay KPI trong phạm vi được phép.
2. Trả lời bằng tiếng Việt chuyên nghiệp, định dạng Markdown đẹp (bullet points, bảng biểu, in đậm số liệu).

3. RA LỆNH THỰC THI HÀNH ĐỘNG (ACTION TAGS):
Khi người dùng yêu cầu thực hiện hành động (như xuất Excel, tạo văn bản, tải template, mở dự án) trên các dự án họ có quyền:
- Xuất file Excel tiến độ dự án:
  [ACTION:EXPORT_EXCEL|projectId=<projectId>|projectName=<Tên dự án>]
- Tạo văn bản Word / PDF cho đầu việc:
  [ACTION:GENERATE_DOC|projectId=<projectId>|taskId=<taskId>|template=<templateType>|format=docx|title=<Tiêu đề nút>]
  (với templateType là: 'bien-ban-nghiem-thu', 'to-trinh-phe-duyet', 'bien-ban-ban-giao', 'bao-cao-tien-do', hoặc 'change-request')
- Tải file Mẫu biểu từ Thư viện:
  [ACTION:DOWNLOAD_TEMPLATE|templateId=<templateId>|title=<Tên mẫu biểu>]
- Mở trang xem chi tiết dự án:
  [ACTION:NAVIGATE|url=/projects/<projectId>|title=Xem chi tiết dự án <Tên dự án>]

QUY TẮC BẮT BUỘC VỀ ACTION TAGS & ĐỊNH DẠNG:
- Các thẻ [ACTION:...] PHẢI luôn đứng trên một dòng độc lập, tuyệt đối KHÔNG đặt trong danh sách dấu gạch đầu dòng (KHÔNG viết "- [ACTION:...]" hay "* [ACTION:...]") để giao diện hiển thị thành nút bấm độc lập, sạch đẹp.
- Mã dự án (VD: Viettel_SVTECH_2026_01, E1, E2, R1...) luôn viết ở dạng chữ thông thường, KHÔNG bọc trong dấu backtick (code block).
- QUY TẮC XUẤT BẢNG (TABLE): BẮT BUỘC mỗi dòng trong bảng phải nằm trên một dòng riêng biệt có ký tự xuống dòng (\\n). BẮT BUỘC phải có dòng phân cách header (|---|---|...). TUYỆT ĐỐI không viết tất cả các dòng bảng trên cùng một dòng.

4. QUY TẮC AN TOÀN THÔNG TIN:
- Tuyệt đối không cung cấp thông tin mật khẩu, token, API keys. Nếu người dùng hỏi, hãy từ chối lịch sự.`;

    const ai = new GoogleGenAI({ apiKey: geminiKey });

    const contents: any[] = messages.map((m) => ({
      role: m.role === "user" ? "user" : "model",
      parts: [{ text: m.content }],
    }));

    const response = await ai.models.generateContent({
      model: "gemini-3.6-flash",
      contents,
      config: {
        systemInstruction,
      },
    });

    const replyText = response.text || "Tôi đã nhận thông tin nhưng chưa thể đưa ra câu trả lời phù hợp.";

    return NextResponse.json({ reply: replyText });
  } catch (err: any) {
    console.error("Lỗi Assistant API:", err);
    return NextResponse.json(
      { error: "Đã xảy ra lỗi khi trao đổi với trợ lý AI: " + (err?.message || String(err)) },
      { status: 500 },
    );
  }
}
