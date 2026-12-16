"use client";

import { useState, type ReactNode } from "react";

import { ApiError } from "@/lib/applications/api-client";
import { cn } from "@/lib/utils";

import { focusRing } from "./primitives";

export const fieldClass = cn(
  "w-full rounded-control border border-edge bg-panel px-2.5 py-1.5 text-ui text-ink placeholder:text-ink-muted outline-none focus-visible:border-brand focus-visible:ring-2 focus-visible:ring-brand/30",
);

export const linkButton = cn("rounded px-1 text-ui text-ink-muted hover:text-ink", focusRing);

export const saveButton = cn(
  "inline-flex h-8 items-center gap-1.5 rounded-control bg-ink px-3 text-ui font-medium text-panel hover:opacity-90 disabled:opacity-50",
  focusRing,
);

export function Section({
  title,
  action,
  children,
}: {
  title: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="border-b border-line px-[18px] py-5">
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-heading text-ink">{title}</h3>
        {action}
      </div>
      <div className="mt-3">{children}</div>
    </section>
  );
}

type RunResult =
  | { ok: true }
  | { ok: false; message: string; fieldErrors: Record<string, string[]> };

export function useAsyncAction() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function run(action: () => Promise<void>, fallback: string): Promise<RunResult> {
    setBusy(true);
    setError(null);
    try {
      await action();
      return { ok: true };
    } catch (error) {
      if (error instanceof ApiError) {
        setError(error.message);
        return { ok: false, message: error.message, fieldErrors: error.fieldErrors };
      }
      setError(fallback);
      return { ok: false, message: fallback, fieldErrors: {} };
    } finally {
      setBusy(false);
    }
  }

  return { busy, error, setError, run };
}
