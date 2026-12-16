"use client";

import { DesignIcon } from "./design-icon";

import { timeInStage } from "@/lib/applications/dates";
import { WORK_MODE_LABEL, type Application } from "@/lib/applications/types";
import { cn } from "@/lib/utils";

import { CompanyAvatar, DueLabel, NeedsStepChip, Tag, focusRing } from "./primitives";

type Props = {
  application: Application;
  selected: boolean;
  onOpen: (id: number) => void;
};

export function ApplicationCard({ application: app, selected, onOpen }: Props) {
  return (
    <button
      type="button"
      onClick={() => onOpen(app.id)}
      draggable
      onDragStart={(event) => {
        event.dataTransfer.setData("application/x-offerline-id", String(app.id));
        event.dataTransfer.effectAllowed = "move";
      }}
      aria-current={selected ? "true" : undefined}
      aria-label={`${app.company}, ${app.role}`}
      data-testid="application-card"
      className={cn(
        "group flex w-full flex-col gap-[9px] rounded-card border bg-raised p-3 text-left shadow-card transition-colors hover:border-ink-muted/40",
        selected ? "border-brand ring-1 ring-brand" : "border-edge",
        focusRing,
      )}
    >
      <span className="flex items-center gap-2 text-meta text-ink-muted">
        <CompanyAvatar company={app.company} />
        <span className="truncate">{app.company}</span>
        <span aria-hidden className="ml-auto leading-none">···</span>
      </span>
      <span className="text-[13.5px] leading-[18.9px] font-medium text-ink">{app.role}</span>
      {app.nextStep ? (
        <span className="flex items-start gap-1.5 text-meta text-ink-nav">
          <span className="mt-[3px]"><DesignIcon name="next" /></span>
          <span className="line-clamp-2">{app.nextStep.title}</span>
        </span>
      ) : (
        <span className="flex items-center justify-between gap-2 text-meta text-ink-muted">
          <span className="flex items-center gap-1.5">
            <DesignIcon name="next" />
            No next step yet
          </span>
          {app.isClosed ? null : <NeedsStepChip />}
        </span>
      )}
      {app.workMode || app.location ? (
        <span className="flex flex-wrap items-center gap-2">
          {app.workMode ? <Tag>{WORK_MODE_LABEL[app.workMode]}</Tag> : null}
          {app.location ? <span className="text-caption text-ink-muted">{app.location}</span> : null}
        </span>
      ) : null}
      <span className="mt-1 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-t border-line pt-2.5">
        <DueLabel dueDate={app.nextStep?.dueDate} className="whitespace-nowrap" />
        <span className="inline-flex items-center gap-1.5 text-meta whitespace-nowrap text-ink-muted">
          <DesignIcon name="clock" />
          {timeInStage(app.stageChangedAt)}
        </span>
      </span>
    </button>
  );
}
