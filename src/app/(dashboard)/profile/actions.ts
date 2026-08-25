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

export async function updatePasswordAction(
  _prevState: ProfileActionState,
  formData: FormData,
): Promise<ProfileActionState> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Chưa đăng nhập.", success: false };

  const newPassword = (formData.get("newPassword") as string) ?? "";
  const confirmPassword = (formData.get("confirmPassword") as string) ?? "";

  if (newPassword.length < 6) {
    return { error: "Mật khẩu mới phải ít nhất 6 ký tự.", success: false };
  }
  if (newPassword !== confirmPassword) {
    return { error: "Xác nhận mật khẩu không khớp.", success: false };
  }

  const { error } = await supabase.auth.updateUser({ password: newPassword });
  if (error) return { error: error.message, success: false };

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
