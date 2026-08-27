"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export interface ProfileActionState {
  error: string | null;
  success: boolean;
}

export async function updateProfileAction(
  _prevState: ProfileActionState,
  formData: FormData,
): Promise<ProfileActionState> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Chưa đăng nhập.", success: false };

  const fullName = (formData.get("fullName") as string)?.trim() || null;
  const department = (formData.get("department") as string)?.trim() || null;
  const phone = (formData.get("phone") as string)?.trim() || null;

  if (!fullName) return { error: "Họ tên không được để trống.", success: false };

  const { error } = await supabase
    .from("profiles")
    .update({
      full_name: fullName,
      department,
      phone,
    })
    .eq("id", user.id);

  if (error) return { error: error.message, success: false };

  revalidatePath("/profile");
  revalidatePath("/", "layout"); // header cũng hiển thị tên
  return { error: null, success: true };
}

import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import {
  checkPasswordLockout,
  recordFailedPasswordAttempt,
  resetPasswordAttempts,
} from "@/lib/security/password-rate-limit";

export async function updatePasswordAction(
  _prevState: ProfileActionState,
  formData: FormData,
): Promise<ProfileActionState> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user || !user.email) return { error: "Chưa đăng nhập.", success: false };

  // 1. Kiểm tra trạng thái khóa do nhập sai nhiều lần
  const lockout = checkPasswordLockout(user.id);
  if (lockout.isLocked) {
    return {
      error: `Bạn đã nhập sai mật khẩu quá 5 lần. Vui lòng chờ ${lockout.remainingMinutes} phút (${lockout.remainingSeconds} giây) trước khi thử lại.`,
      success: false,
    };
  }

  const currentPassword = (formData.get("currentPassword") as string) ?? "";
  const newPassword = (formData.get("newPassword") as string) ?? "";
  const confirmPassword = (formData.get("confirmPassword") as string) ?? "";

  // 2. Validate dữ liệu đầu vào
  if (!currentPassword) {
    return { error: "Vui lòng nhập mật khẩu hiện tại.", success: false };
  }
  if (newPassword.length < 6) {
    return { error: "Mật khẩu mới phải có ít nhất 6 ký tự.", success: false };
  }
  if (newPassword !== confirmPassword) {
    return { error: "Xác nhận mật khẩu mới không khớp.", success: false };
  }
  if (newPassword === currentPassword) {
    return { error: "Mật khẩu mới không được trùng với mật khẩu hiện tại.", success: false };
  }

  // 3. Xác thực mật khẩu cũ bằng client Supabase độc lập
  const verifyClient = createSupabaseClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );

  const { error: verifyError } = await verifyClient.auth.signInWithPassword({
    email: user.email,
    password: currentPassword,
  });

  if (verifyError) {
    const attemptResult = recordFailedPasswordAttempt(user.id);
    if (attemptResult.isLocked) {
      return {
        error: `Bạn đã nhập sai mật khẩu 5 lần liên tiếp. Chức năng đổi mật khẩu bị tạm khóa trong vòng 5 phút.`,
        success: false,
      };
    }
    return {
      error: `Mật khẩu hiện tại không chính xác. Bạn còn ${attemptResult.remainingAttempts} lần thử trước khi bị khóa 5 phút.`,
      success: false,
    };
  }

  // 4. Cập nhật mật khẩu mới qua session hiện tại
  const { error: updateError } = await supabase.auth.updateUser({ password: newPassword });
  if (updateError) return { error: "Lỗi cập nhật: " + updateError.message, success: false };

  // 5. Đổi mật khẩu thành công -> Reset bộ đếm số lần thử
  resetPasswordAttempts(user.id);

  return { error: null, success: true };
}

export async function uploadAvatarAction(
  _prevState: ProfileActionState,
  formData: FormData,
): Promise<ProfileActionState> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Chưa đăng nhập.", success: false };

  const file = formData.get("avatar") as File | null;
  if (!file || file.size === 0) {
    return { error: "Vui lòng chọn một file ảnh.", success: false };
  }

  // Max 5MB
  if (file.size > 5 * 1024 * 1024) {
    return { error: "Dung lượng ảnh tối đa 5MB.", success: false };
  }

  // Validate type
  if (!file.type.startsWith("image/")) {
    return { error: "File phải có định dạng hình ảnh (JPG, PNG, WebP).", success: false };
  }

  const ext = file.name.split(".").pop() || "jpg";
  const filePath = `${user.id}/avatar-${Date.now()}.${ext}`;

  // Upload to Supabase Storage bucket 'avatars'
  const { error: uploadError } = await supabase.storage
    .from("avatars")
    .upload(filePath, file, {
      upsert: true,
      contentType: file.type,
    });

  if (uploadError) {
    return { error: "Lỗi tải ảnh lên: " + uploadError.message, success: false };
  }

  // Get public URL
  const { data: urlData } = supabase.storage.from("avatars").getPublicUrl(filePath);
  const avatarUrl = urlData.publicUrl;

  // Update profile
  const { error: updateError } = await supabase
    .from("profiles")
    .update({ avatar_url: avatarUrl })
    .eq("id", user.id);

  if (updateError) {
    return { error: "Lỗi lưu avatar vào hồ sơ: " + updateError.message, success: false };
  }

  revalidatePath("/profile");
  revalidatePath("/", "layout");
  return { error: null, success: true };
}

export async function removeAvatarAction(): Promise<ProfileActionState> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Chưa đăng nhập.", success: false };

  const { error } = await supabase
    .from("profiles")
    .update({ avatar_url: null })
    .eq("id", user.id);

  if (error) return { error: error.message, success: false };

  revalidatePath("/profile");
  revalidatePath("/", "layout");
  return { error: null, success: true };
}
