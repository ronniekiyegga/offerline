"use client";

import { dueLabel, timeInStage } from "@/lib/applications/dates";
import { STAGE_LABEL, type Application } from "@/lib/applications/types";
import { cn } from "@/lib/utils";

import { CompanyAvatar, DueLabel, NeedsStepChip, StageBadge, focusRing } from "./primitives";

type Props = {
  applications: Application[];
  selectedId: number | null;
  onOpen: (id: number) => void;
  caption: string;
};

function rowLabel(application: Application): string {
  const step = application.nextStep
    ? `next step: ${application.nextStep.title}, ${dueLabel(application.nextStep.dueDate)}`
    : "no next step";
  return `${application.company}, ${application.role}, ${STAGE_LABEL[application.stage]}, ${step}`;
}

export function ListView({ applications, selectedId, onOpen, caption }: Props) {
  return (
    <div className="min-h-0 flex-1 overflow-y-auto px-3 pb-3 sm:px-4">
      <section className="rounded-panel border border-edge bg-panel" aria-label={caption}>
        <div
          aria-hidden
          className="hidden gap-4 border-b border-line px-4 py-2.5 text-caption text-ink-muted md:grid md:grid-cols-[1.1fr_1.2fr_auto_1.5fr_auto] lg:grid-cols-[1.1fr_1.3fr_0.9fr_1.6fr_0.8fr_0.6fr]"
        >
          {["Company", "Role", "Stage", "Next step", "Due"].map((heading) => (
            <span key={heading}>{heading}</span>
          ))}
          <span className="hidden lg:block">In stage</span>
        </div>
        <ul>
          {applications.map((application) => (
            <li key={application.id} className="border-b border-line last:border-b-0">
              <button
                type="button"
                aria-label={rowLabel(application)}
                onClick={() => onOpen(application.id)}
                aria-current={application.id === selectedId ? "true" : undefined}
                data-testid="application-row"
                className={cn(
                  "grid w-full grid-cols-[1fr_auto] gap-x-3 gap-y-1.5 px-4 py-3 text-left text-ui hover:bg-chip md:grid-cols-[1.1fr_1.2fr_auto_1.5fr_auto] lg:grid-cols-[1.1fr_1.3fr_0.9fr_1.6fr_0.8fr_0.6fr] md:items-center md:gap-4",
                  application.id === selectedId && "bg-chip",
                  focusRing,
                )}
              >
                <span className="flex min-w-0 items-center gap-2 text-ink">
                  <CompanyAvatar company={application.company} />
                  <span className="truncate">{application.company}</span>
                </span>
                <span className="col-start-1 truncate text-ink-nav md:col-start-auto">
                  {application.role}
                </span>
                <span className="col-start-2 row-start-1 justify-self-end md:col-start-auto md:row-start-auto md:justify-self-start">
                  <StageBadge stage={application.stage} />
                </span>
                <span className="col-span-2 flex min-w-0 items-center gap-2 text-ink-nav md:col-span-1">
                  {application.nextStep ? (
                    <span className="truncate">{application.nextStep.title}</span>
                  ) : (
                    <>
                      <span className="text-ink-muted">No next step yet</span>
                      {application.isClosed ? null : <NeedsStepChip />}
                    </>
                  )}
                </span>
                <span className="col-span-2 flex items-center justify-between md:col-span-1 md:block">
                  <DueLabel dueDate={application.nextStep?.dueDate} className="whitespace-nowrap" />
                  <span className="text-meta text-ink-muted md:hidden">{timeInStage(application.stageChangedAt)}</span>
                </span>
                <span className="hidden text-meta whitespace-nowrap text-ink-muted lg:block">
                  {timeInStage(application.stageChangedAt).replace(" in stage", "")}
                </span>
              </button>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
