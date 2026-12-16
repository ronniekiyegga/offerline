"use client";

import { useState } from "react";
import { DesignIcon } from "./design-icon";

import { dueState, formatDueDate } from "@/lib/applications/dates";
import { STAGE_LABEL, isClosedStage, type ActiveStage, type Application, type Stage } from "@/lib/applications/types";
import { cn } from "@/lib/utils";

import { ApplicationCard } from "./application-card";
import { StageBadge, focusRing } from "./primitives";

type Props = {
  stages: readonly Stage[];
  applications: Application[];
  selectedId: number | null;
  onOpen: (id: number) => void;
  onAdd: (stage: ActiveStage) => void;
  onMove: (id: number, stage: Stage) => void;
};

function columnSummary(applications: Application[]): string {
  const dated = applications.filter((application) => application.nextStep?.dueDate);
  const overdue = dated.filter((application) => dueState(application.nextStep!.dueDate) === "overdue").length;
  const today = dated.filter((application) => dueState(application.nextStep!.dueDate) === "today").length;
  if (overdue || today) {
    return [overdue ? `${overdue} overdue` : null, today ? `${today} due today` : null].filter(Boolean).join(" · ");
  }
  const upcoming = dated.map((application) => application.nextStep!.dueDate!).sort()[0];
  return upcoming ? `Next due ${formatDueDate(upcoming)}` : "No next steps due";
}

export function BoardView({ stages, applications, selectedId, onOpen, onAdd, onMove }: Props) {
  const [dropStage, setDropStage] = useState<Stage | null>(null);
  return (
    <div
      className="flex min-h-0 flex-1 snap-x snap-mandatory gap-2.5 overflow-auto px-3 sm:px-[18px] lg:snap-none"
      role="list"
      aria-label="Pipeline board"
    >
      {stages.map((stage) => {
        const items = applications.filter((application) => application.stage === stage);
        return (
          <section
            key={stage}
            onDragOver={(event) => {
              if (!event.dataTransfer.types.includes("application/x-offerline-id")) return;
              event.preventDefault();
              event.dataTransfer.dropEffect = "move";
              setDropStage(stage);
            }}
            onDragLeave={(event) => {
              if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDropStage(null);
            }}
            onDrop={(event) => {
              event.preventDefault();
              setDropStage(null);
              const id = Number(event.dataTransfer.getData("application/x-offerline-id"));
              if (applications.some((app) => app.id === id && app.stage !== stage)) onMove(id, stage);
            }}
            role="listitem"
            aria-label={`${STAGE_LABEL[stage]}, ${items.length} ${items.length === 1 ? "application" : "applications"}`}
            className={cn("flex w-[min(300px,82vw)] shrink-0 snap-start flex-col rounded-panel bg-column p-2 lg:w-auto lg:min-w-[208px] lg:flex-1", dropStage === stage && "ring-2 ring-inset ring-brand")}
          >
            <header className="px-1 pt-0.5 pb-2">
              <div className="flex items-center gap-2">
                <StageBadge stage={stage} />
                <span className="rounded-tag bg-chip px-1.5 text-caption text-ink-muted">{items.length}</span>
                {isClosedStage(stage) ? null : (
                  <button
                    type="button"
                    onClick={() => onAdd(stage as ActiveStage)}
                    aria-label={`Add application to ${STAGE_LABEL[stage]}`}
                    className={cn("ml-auto grid size-7 place-items-center rounded-control text-ink-muted hover:bg-chip hover:text-ink", focusRing)}
                  >
                    <DesignIcon name="plus" />
                  </button>
                )}
              </div>
              <p className="mt-1.5 text-caption text-ink-muted">{columnSummary(items)}</p>
            </header>
            <div className="flex flex-col gap-2">
              {items.length === 0 ? (
                <p className="py-6 text-center text-meta text-ink-muted">No applications</p>
              ) : (
                items.map((app) => (
                  <ApplicationCard key={app.id} application={app} selected={app.id === selectedId} onOpen={onOpen} />
                ))
              )}
            </div>
          </section>
        );
      })}
    </div>
  );
}
