"use client";

import { CircleCheckBig } from "lucide-react";

import { needsAttention, sortApplications } from "@/lib/applications/filters";
import type { Application } from "@/lib/applications/types";

import { ListView } from "./list-view";

type Props = {
  applications: Application[];
  selectedId: number | null;
  onOpen: (id: number) => void;
};

export function TodayView({ applications, selectedId, onOpen }: Props) {
  const { overdue, dueToday } = needsAttention(applications);

  if (overdue.length === 0 && dueToday.length === 0) {
    return (
      <div className="grid flex-1 place-items-center px-6 text-center">
        <div>
          <CircleCheckBig aria-hidden className="mx-auto size-6 text-stage-offer" />
          <p className="mt-3 text-heading text-ink">Nothing due today</p>
          <p className="mt-1 text-ui text-ink-muted">Next steps that are due today or overdue will appear here.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-0 flex-1 space-y-5 overflow-y-auto pt-4">
      {[
        { label: "Overdue", items: overdue },
        { label: "Due today", items: dueToday },
      ].map(({ label, items }) =>
        items.length ? (
          <div key={label} className="flex flex-col">
            <h2 className="px-4 pb-2 text-heading text-ink sm:px-5">
              {label} <span className="text-ink-muted">· {items.length}</span>
            </h2>
            <ListView applications={sortApplications(items, "due")} selectedId={selectedId} onOpen={onOpen} caption={label} />
          </div>
        ) : null,
      )}
    </div>
  );
}
