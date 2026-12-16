"use client";

import { useEffect, useState } from "react";

import { ApiError, applicationsApi } from "@/lib/applications/api-client";
import { runCancellable } from "@/lib/applications/cancellable";
import { formatTimestamp } from "@/lib/applications/dates";
import { describeActivity } from "@/lib/applications/history";
import { STAGE_DOT, type ActivityWithApplication } from "@/lib/applications/types";
import { cn } from "@/lib/utils";

import { CompanyAvatar, controlButton, focusRing } from "./primitives";

type State =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "ready"; items: ActivityWithApplication[] };

export function HistoryView({ refreshKey, onOpen }: { refreshKey: number; onOpen: (id: number) => void }) {
  const [state, setState] = useState<State>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);

  useEffect(
    () =>
      runCancellable((isCancelled) => {
        applicationsApi
          .activity(100)
          .then((items) => {
            if (!isCancelled()) setState({ status: "ready", items });
          })
          .catch((error: unknown) => {
            if (!isCancelled()) {
              setState({
                status: "error",
                message: error instanceof ApiError ? error.message : "History could not be loaded.",
              });
            }
          });
      }),
    [refreshKey, attempt],
  );

  const retry = () => {
    setState({ status: "loading" });
    setAttempt((count) => count + 1);
  };

  if (state.status === "loading") {
    return (
      <div className="flex-1 space-y-3 p-4" aria-busy="true">
        {[0, 1, 2, 3].map((skeleton) => (
          <div key={skeleton} className="h-14 animate-pulse rounded-card bg-column" />
        ))}
        <span className="sr-only">Loading history</span>
      </div>
    );
  }
  if (state.status === "error") {
    return (
      <div role="alert" className="p-6">
        <p className="text-heading text-ink">History isn’t available</p>
        <p className="mt-1 text-ui text-ink-muted">{state.message}</p>
        <button type="button" onClick={retry} className={cn(controlButton, "mt-4")}>
          Try again
        </button>
      </div>
    );
  }
  if (state.items.length === 0) {
    return <p className="p-6 text-ui text-ink-muted">Changes to your applications will appear here.</p>;
  }

  return (
    <div className="min-h-0 flex-1 overflow-y-auto p-3 sm:p-4">
      <ol className="divide-y divide-line rounded-panel border border-edge bg-panel">
        {state.items.map((item) => (
          <li key={item.id}>
            <button
              type="button"
              onClick={() => onOpen(item.applicationId)}
              className={cn("flex w-full items-start gap-3 px-4 py-3 text-left hover:bg-chip", focusRing)}
            >
              <span
                aria-hidden
                className={cn("mt-1.5 size-2.5 shrink-0 rounded-[3px]", item.type === "STAGE_CHANGED" && item.toStage ? STAGE_DOT[item.toStage] : "bg-ink-muted")}
              />
              <span className="min-w-0 flex-1">
                <span className="block text-ui text-ink">{describeActivity(item)}</span>
                {item.reason ? <span className="mt-0.5 block text-meta text-ink-nav">Reason: {item.reason}</span> : null}
                <span className="mt-1 flex items-center gap-1.5 text-meta text-ink-muted">
                  <CompanyAvatar company={item.application.company} />
                  <span className="truncate">
                    {item.application.company} · {item.application.role}
                  </span>
                </span>
              </span>
              <time dateTime={item.createdAt} className="shrink-0 text-meta text-ink-muted">
                {formatTimestamp(item.createdAt)}
              </time>
            </button>
          </li>
        ))}
      </ol>
    </div>
  );
}
