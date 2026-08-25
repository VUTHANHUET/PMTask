"use client";

import { useState, useRef, useActionState } from "react";
import { Camera, Trash2, UploadCloud, CheckCircle2, AlertCircle } from "lucide-react";
import { UserAvatar } from "@/components/ui/user-avatar";
import { Button } from "@/components/ui";
import { uploadAvatarAction, removeAvatarAction, type ProfileActionState } from "@/app/(dashboard)/profile/actions";

const initialState: ProfileActionState = { error: null, success: false };

export function AvatarUploadForm({
  currentAvatarUrl,
  fullName,
}: {
  currentAvatarUrl?: string | null;
  fullName?: string | null;
}) {
  const [state, formAction, pending] = useActionState(uploadAvatarAction, initialState);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [removing, setRemoving] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (!file.type.startsWith("image/")) {
        alert("Vui lòng chọn một file hình ảnh (JPG, PNG, WebP).");
        return;
      }
      if (file.size > 5 * 1024 * 1024) {
        alert("Dung lượng file tối đa 5MB.");
        return;
      }
      const url = URL.createObjectURL(file);
      setPreviewUrl(url);
    }
  };

  const handleRemove = async () => {
    if (!confirm("Bạn có chắc chắn muốn xoá ảnh đại diện hiện tại?")) return;
    setRemoving(true);
    try {
      await removeAvatarAction();
      setPreviewUrl(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
    } finally {
      setRemoving(false);
    }
  };

  const displayUrl = previewUrl || currentAvatarUrl;

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-5">
        {/* Avatar Display with Camera Overlay */}
        <div className="relative group">
          <UserAvatar
            name={fullName}
            avatarUrl={displayUrl}
            size="2xl"
            className="ring-4 ring-gray-3/50 shadow-md transition-transform group-hover:scale-102"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="absolute bottom-0 right-0 flex h-8 w-8 items-center justify-center rounded-full bg-viettel-red text-white shadow-md transition-all hover:bg-viettel-red-dark hover:scale-110 active:scale-95"
            title="Chọn ảnh mới"
          >
            <Camera className="h-4 w-4" />
          </button>
        </div>

        {/* Action Controls */}
        <div className="flex flex-col gap-2">
          <input
            ref={fileInputRef}
            type="file"
            name="avatar"
            accept="image/jpeg,image/png,image/webp,image/gif"
            onChange={handleFileChange}
            className="hidden"
          />

          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="secondary"
              onClick={() => fileInputRef.current?.click()}
              className="text-xs"
            >
              <UploadCloud className="h-4 w-4 mr-1.5" />
              Chọn ảnh
            </Button>

            {currentAvatarUrl && (
              <Button
                type="button"
                variant="secondary"
                onClick={handleRemove}
                disabled={removing}
                className="text-xs !border-viettel-red/30 !text-viettel-red hover:!bg-viettel-red/10"
              >
                <Trash2 className="h-3.5 w-3.5 mr-1" />
                {removing ? "Đang xoá..." : "Xoá avatar"}
              </Button>
            )}
          </div>

          <p className="text-[11px] text-gray-2">
            Định dạng hỗ trợ: JPG, PNG, WebP (Tối đa 5MB).
          </p>
        </div>
      </div>

      {previewUrl && (
        <div className="flex items-center gap-2 pt-1">
          <Button type="submit" disabled={pending} className="text-xs">
            {pending ? "Đang lưu..." : "Lưu ảnh đại diện"}
          </Button>
          <button
            type="button"
            onClick={() => {
              setPreviewUrl(null);
              if (fileInputRef.current) fileInputRef.current.value = "";
            }}
            className="text-xs text-gray-1 hover:text-ink underline"
          >
            Huỷ thay đổi
          </button>
        </div>
      )}

      {state.error && (
        <div className="flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 p-2.5 text-xs text-red-700">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{state.error}</span>
        </div>
      )}

      {state.success && (
        <div className="flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 p-2.5 text-xs text-emerald-700">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>Đã cập nhật ảnh đại diện thành công!</span>
        </div>
      )}
    </form>
  );
}
