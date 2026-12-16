"use client";

import { Dialog } from "@base-ui/react/dialog";
import type { ComponentProps, ReactNode } from "react";

import { cn } from "@/lib/utils";

import { focusRing } from "./primitives";

type ModalProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  icon: ReactNode;
  title: string;
  description?: ReactNode;
  children: ReactNode;
  className?: string;
};

export function Modal({ open, onOpenChange, icon, title, description, children, className }: ModalProps) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-50 bg-black/55 backdrop-blur-[3px] transition-opacity data-[ending-style]:opacity-0 data-[starting-style]:opacity-0" />
        <Dialog.Popup
          className={cn(
            "font-app fixed top-1/2 left-1/2 z-50 max-h-[calc(100dvh-1.5rem)] w-[min(560px,calc(100vw-1.5rem))] -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-modal border border-modal-edge bg-modal p-5 text-modal-ink shadow-modal backdrop-blur-2xl transition-[opacity,transform] outline-none data-[ending-style]:scale-[0.98] data-[ending-style]:opacity-0 data-[starting-style]:scale-[0.98] data-[starting-style]:opacity-0 sm:p-7",
            className,
          )}
        >
          <div className="flex gap-4">
            <span aria-hidden className="grid size-11 shrink-0 place-items-center rounded-[11px] bg-white text-zinc-900 [&_svg]:size-[18px]">
              {icon}
            </span>
            <div className="min-w-0">
              <Dialog.Title className="text-[19px] leading-tight font-semibold tracking-tight">{title}</Dialog.Title>
              {description ? (
                <Dialog.Description className="mt-1.5 text-ui text-modal-muted">{description}</Dialog.Description>
              ) : null}
            </div>
          </div>
          {children}
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

export const modalLabel = "block text-ui text-modal-label";
export const modalHint = "text-modal-placeholder";

export const modalField = cn(
  "mt-1.5 w-full rounded-control border border-modal-field-edge bg-modal-field px-3 py-2 text-ui text-modal-ink placeholder:text-modal-placeholder outline-none transition-colors focus-visible:border-white/35 focus-visible:ring-2 focus-visible:ring-white/15 aria-invalid:border-overdue/70 [color-scheme:dark]",
);

export const modalSecondaryButton = cn(
  "inline-flex h-9 items-center rounded-control bg-white/10 px-3.5 text-ui font-medium text-modal-ink transition-colors hover:bg-white/15 disabled:opacity-60",
  focusRing,
);

export const modalPrimaryButton = cn(
  "inline-flex h-9 items-center gap-2 rounded-control bg-white px-3.5 text-ui font-semibold text-zinc-900 transition-colors hover:bg-zinc-200 disabled:cursor-not-allowed disabled:bg-white/25 disabled:text-white/60",
  focusRing,
);

export function FieldError({ id, messages }: { id: string; messages?: string[] }) {
  if (!messages?.length) return null;
  return (
    <p id={id} className="mt-1.5 text-meta text-[#ff9aa9]">
      {messages[0]}
    </p>
  );
}

export function ModalActions(props: ComponentProps<"div">) {
  return <div {...props} className={cn("mt-7 flex justify-end gap-2.5", props.className)} />;
}

export const ModalClose = Dialog.Close;
