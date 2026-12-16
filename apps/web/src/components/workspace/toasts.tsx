"use client";

import { Toast } from "@base-ui/react/toast";
import { X } from "lucide-react";
import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

function ToastList() {
  const { toasts } = Toast.useToastManager();
  return (
    <Toast.Portal>
      <Toast.Viewport className="fixed right-4 bottom-4 z-[60] flex w-[min(360px,calc(100vw-2rem))] flex-col gap-2 outline-none">
        {toasts.map((toast) => (
          <Toast.Root
            key={toast.id}
            toast={toast}
            className={cn(
              "flex items-start gap-3 rounded-card border bg-raised px-3.5 py-3 text-ui text-ink shadow-modal",
              toast.type === "error" ? "border-overdue/40" : "border-edge",
            )}
          >
            <Toast.Content className="min-w-0 flex-1">
              <Toast.Title className="font-medium" />
              <Toast.Description className="mt-0.5 text-meta text-ink-muted" />
            </Toast.Content>
            <Toast.Close aria-label="Dismiss" className="rounded p-0.5 text-ink-muted hover:text-ink">
              <X className="size-3.5" />
            </Toast.Close>
          </Toast.Root>
        ))}
      </Toast.Viewport>
    </Toast.Portal>
  );
}

export function ToastProvider({ children }: { children: ReactNode }) {
  return (
    <Toast.Provider timeout={4000}>
      {children}
      <ToastList />
    </Toast.Provider>
  );
}

export function useNotify() {
  const manager = Toast.useToastManager();
  return {
    success: (title: string, description?: string) => manager.add({ title, description, type: "success" }),
    error: (title: string, description?: string) => manager.add({ title, description, type: "error", timeout: 7000 }),
  };
}
