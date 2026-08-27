/**
 * Quản lý giới hạn số lần nhập sai mật khẩu cũ (Rate Limiting & Lockout):
 * - Tối đa 5 lần nhập sai liên tiếp.
 * - Khóa chức năng đổi mật khẩu trong vòng 5 phút (300 giây) nếu vượt quá 5 lần.
 */

interface AttemptRecord {
  count: number;
  lockedUntil: number | null;
  lastAttemptAt: number;
}

const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_DURATION_MS = 5 * 60 * 1000; // 5 phút

// In-memory store (key: userId)
const attemptsStore = new Map<string, AttemptRecord>();

export function checkPasswordLockout(userId: string): {
  isLocked: boolean;
  remainingSeconds: number;
  remainingMinutes: number;
  attempts: number;
} {
  const record = attemptsStore.get(userId);
  if (!record) {
    return { isLocked: false, remainingSeconds: 0, remainingMinutes: 0, attempts: 0 };
  }

  const now = Date.now();

  // Đang trong thời gian bị khóa
  if (record.lockedUntil && now < record.lockedUntil) {
    const remainingSeconds = Math.ceil((record.lockedUntil - now) / 1000);
    const remainingMinutes = Math.ceil(remainingSeconds / 60);
    return {
      isLocked: true,
      remainingSeconds,
      remainingMinutes,
      attempts: record.count,
    };
  }

  // Đã hết thời gian khóa -> tự động mở khóa & reset đếm
  if (record.lockedUntil && now >= record.lockedUntil) {
    attemptsStore.delete(userId);
    return { isLocked: false, remainingSeconds: 0, remainingMinutes: 0, attempts: 0 };
  }

  return {
    isLocked: false,
    remainingSeconds: 0,
    remainingMinutes: 0,
    attempts: record.count,
  };
}

export function recordFailedPasswordAttempt(userId: string): {
  isLocked: boolean;
  remainingSeconds: number;
  remainingMinutes: number;
  attempts: number;
  remainingAttempts: number;
} {
  const now = Date.now();
  const record = attemptsStore.get(userId) || {
    count: 0,
    lockedUntil: null,
    lastAttemptAt: now,
  };

  record.count += 1;
  record.lastAttemptAt = now;

  if (record.count >= MAX_FAILED_ATTEMPTS) {
    record.lockedUntil = now + LOCKOUT_DURATION_MS;
    attemptsStore.set(userId, record);

    const remainingSeconds = Math.ceil(LOCKOUT_DURATION_MS / 1000);
    const remainingMinutes = Math.ceil(remainingSeconds / 60);

    return {
      isLocked: true,
      remainingSeconds,
      remainingMinutes,
      attempts: record.count,
      remainingAttempts: 0,
    };
  }

  attemptsStore.set(userId, record);

  return {
    isLocked: false,
    remainingSeconds: 0,
    remainingMinutes: 0,
    attempts: record.count,
    remainingAttempts: MAX_FAILED_ATTEMPTS - record.count,
  };
}

export function resetPasswordAttempts(userId: string): void {
  attemptsStore.delete(userId);
}
