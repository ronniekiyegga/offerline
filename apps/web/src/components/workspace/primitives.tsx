import { CircleDotDashed } from "lucide-react";
import { DesignIcon } from "./design-icon";
import type { ReactNode } from "react";

import { dueLabel, dueState } from "@/lib/applications/dates";
import { STAGE_LABEL, STAGE_TONE, type Stage } from "@/lib/applications/types";
import { cn } from "@/lib/utils";

export const focusRing =
  "outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-shell";

export const controlButton = cn(
  "inline-flex h-8 items-center gap-1.5 rounded-control border border-edge bg-raised px-2.5 text-ui text-ink-nav transition-colors hover:text-ink disabled:pointer-events-none disabled:opacity-50 [&_svg]:size-3.5 [&_svg]:shrink-0",
  focusRing,
);

export const primaryButton = cn(
  "inline-flex h-8 items-center gap-1.5 rounded-control bg-[linear-gradient(205deg,#ac32e4_0%,#7918f2_48%,#4801ff_100%)] px-3 text-ui font-medium text-brand-ink transition-[filter] hover:brightness-110 disabled:pointer-events-none disabled:opacity-60 [&_svg]:size-3.5",
  focusRing,
);

export const menuPopup =
  "z-50 min-w-48 rounded-control border border-edge bg-raised p-1 text-ui text-ink shadow-modal outline-none";

export const menuItem =
  "flex cursor-default items-center gap-2 rounded-[7px] px-2.5 py-1.5 text-ink-nav outline-none select-none data-[highlighted]:bg-chip data-[highlighted]:text-ink data-[disabled]:opacity-50";

export function StageBadge({ stage, className }: { stage: Stage; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-chip px-2 py-0.5 text-meta font-medium whitespace-nowrap",
        STAGE_TONE[stage],
        className,
      )}
    >
      <CircleDotDashed aria-hidden className="size-3.5" />
      {STAGE_LABEL[stage]}
    </span>
  );
}

const AVATAR_TONES = [
  "bg-emerald-600",
  "bg-indigo-500",
  "bg-orange-600",
  "bg-amber-700",
  "bg-blue-600",
  "bg-teal-600",
  "bg-violet-600",
  "bg-rose-600",
  "bg-green-600",
  "bg-zinc-600",
];

function isInitialChar(character: string): boolean {
  return character.toLowerCase() !== character.toUpperCase() || (character >= "0" && character <= "9");
}

function splitCompanyTokens(company: string): string[] {
  return company
    .split("&")
    .flatMap((part) => part.split(" "))
    .map((part) => part.trim())
    .filter(Boolean);
}

function initials(company: string): string {
  const words = splitCompanyTokens(company)
    .map((word) => [...word].filter(isInitialChar).join(""))
    .filter(Boolean);
  const letters = words.length > 1 ? words[0]![0]! + words[1]![0]! : (words[0] ?? "?").slice(0, 1);
  return letters.toUpperCase();
}

export function CompanyAvatar({ company, size = "sm" }: { company: string; size?: "sm" | "md" }) {
  let hash = 0;
  for (const character of company.toLowerCase()) hash = (hash * 31 + character.charCodeAt(0)) >>> 0;
  return (
    <span
      aria-hidden
      className={cn(
        "inline-grid shrink-0 place-items-center rounded-[5px] font-semibold text-white",
        AVATAR_TONES[hash % AVATAR_TONES.length],
        size === "sm" ? "size-[18px] text-[9.5px]" : "size-8 rounded-[8px] text-[12.5px]",
      )}
    >
      {initials(company)}
    </span>
  );
}

const DUE_TONE = {
  overdue: "text-overdue",
  today: "text-due-today",
  upcoming: "text-ink-muted",
  none: "text-ink-muted",
} as const;

export function DueLabel({ dueDate, className }: { dueDate: string | null | undefined; className?: string }) {
  const state = dueState(dueDate);
  return (
    <span className={cn("inline-flex items-center gap-1.5 text-meta", DUE_TONE[state], className)}>
      <DesignIcon name={state === "overdue" ? "overdue" : state === "today" ? "todayDue" : "calendar"} />
      {dueLabel(dueDate)}
    </span>
  );
}

export function Tag({ children }: { children: ReactNode }) {
  return <span className="rounded-tag bg-chip px-1.5 py-0.5 text-caption text-chip-ink">{children}</span>;
}

export function NeedsStepChip() {
  return (
    <span className="rounded-tag bg-needs-step-tint px-1.5 py-0.5 text-caption font-medium text-needs-step whitespace-nowrap">
      Needs a step
    </span>
  );
}

export function Spinner({ className }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={cn("inline-block size-3.5 animate-spin rounded-full border-2 border-current border-t-transparent", className)}
    />
  );
}
