"use client";

import { useTransition, type ReactNode } from "react";
import { Button } from "./button";
import { cn } from "@/lib/utils/cn";

interface ConfirmDeleteButtonProps {
  confirmMessage: string;
  action: () => Promise<void>;
  label?: string;
  className?: string;
  children?: ReactNode;
}

/** Bọc server action (đã bind sẵn tham số) trong window.confirm() trước khi gọi — dùng cho mọi thao tác xoá. */
export function ConfirmDeleteButton({
  confirmMessage,
  action,
  label = "Xoá",
  className,
  children,
}: ConfirmDeleteButtonProps) {
  const [isPending, startTransition] = useTransition();

  return (
    <Button
      type="button"
      variant="ghost"
      disabled={isPending}
      onClick={() => {
        if (window.confirm(confirmMessage)) {
          startTransition(() => {
            void action();
          });
        }
      }}
      className={cn("text-viettel-red-dark hover:bg-viettel-red/10", className)}
    >
      {isPending ? "..." : children ?? label}
    </Button>
  );
}
