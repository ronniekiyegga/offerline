"use client";

import { formatTimestamp, localDateString } from "@/lib/applications/dates";
import { describeActivity } from "@/lib/applications/history";
import { STAGE_DOT, type Activity } from "@/lib/applications/types";
import { cn } from "@/lib/utils";

import { Section } from "./detail-shared";

export function HistorySection({ history }: { history: Activity[] }) {
  const today = localDateString();

  return (
    <Section title="History">
      <ol className="relative space-y-4">
        {history.map((item, index) => {
          const sameDay = localDateString(new Date(item.createdAt)) === today;
          const stamp = formatTimestamp(item.createdAt);
          return (
            <li key={item.id} className="relative flex gap-3">
              {index < history.length - 1 ? (
                <span aria-hidden className="absolute top-4 left-[4.5px] h-[calc(100%+4px)] w-px bg-line" />
              ) : null}
              <span
                aria-hidden
                className={cn(
                  "mt-1.5 size-2.5 shrink-0 rounded-[3px]",
                  item.type === "CREATED"
                    ? "bg-ink-muted"
                    : item.type === "STAGE_CHANGED" && item.toStage
                      ? STAGE_DOT[item.toStage]
                      : "bg-stage-offer",
                )}
              />
              <div className="min-w-0">
                <p className="text-ui text-ink">{describeActivity(item)}</p>
                {item.reason ? <p className="mt-0.5 text-meta text-ink-nav">Reason: {item.reason}</p> : null}
                {item.type === "CREATED" && item.detail ? (
                  <p className="mt-0.5 text-meta text-ink-muted">{item.detail}</p>
                ) : null}
                <p className="mt-0.5 text-meta text-ink-muted">
                  <time dateTime={item.createdAt}>
                    {sameDay ? `Today, ${stamp.split(", ").pop()}` : stamp}
                  </time>
                </p>
              </div>
            </li>
          );
        })}
      </ol>
    </Section>
  );
}
