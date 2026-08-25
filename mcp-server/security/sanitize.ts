/**
 * Bộ lọc bảo mật an toàn cho MCP Server:
 * Tuyệt đối CHẶN và LOẠI BỎ mọi trường nhạy cảm liên quan đến tài khoản,
 * mật khẩu, password hashes, auth tokens, session tokens, API keys.
 */

const SENSITIVE_KEYWORDS = [
  "password",
  "mat_khau",
  "hash",
  "token",
  "secret",
  "api_key",
  "auth",
  "credential",
  "encrypted",
  "session",
  "jwt",
  "cookie",
];

/**
 * Kiểm tra xem một câu hỏi/truy vấn có cố tình yêu cầu thông tin tài khoản, mật khẩu hay không.
 */
export function isSecurityRestrictedQuery(query: string): boolean {
  const lower = query.toLowerCase();
  if (
    lower.includes("mật khẩu") ||
    lower.includes("mat khau") ||
    lower.includes("password") ||
    lower.includes("tài khoản và mật khẩu") ||
    lower.includes("api key") ||
    lower.includes("secret key") ||
    lower.includes("auth token")
  ) {
    return true;
  }
  return false;
}

/**
 * Loại bỏ triệt để các trường nhạy cảm khỏi bất kỳ đối tượng dữ liệu nào trước khi trả về cho AI.
 */
export function sanitizeData<T>(data: T): T {
  if (!data) return data;

  if (Array.isArray(data)) {
    return data.map((item) => sanitizeData(item)) as unknown as T;
  }

  if (typeof data === "object") {
    const sanitized: Record<string, any> = {};
    for (const [key, value] of Object.entries(data)) {
      const lowerKey = key.toLowerCase();
      const isSensitive = SENSITIVE_KEYWORDS.some((kw) => lowerKey.includes(kw));

      if (isSensitive) {
        continue; // Bỏ qua hoàn toàn trường nhạy cảm
      }

      if (typeof value === "object" && value !== null) {
        sanitized[key] = sanitizeData(value);
      } else {
        sanitized[key] = value;
      }
    }
    return sanitized as T;
  }

  return data;
}
