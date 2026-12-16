"use client";

import { useState, type FormEvent } from "react";

import { applicationsApi } from "@/lib/applications/api-client";
import type { ApplicationDetail } from "@/lib/applications/types";
import { cn } from "@/lib/utils";

import { fieldClass, linkButton, saveButton, Section, useAsyncAction } from "./detail-shared";
import { controlButton, DueLabel, Spinner } from "./primitives";
import { useNotify } from "./toasts";

type Props = {
  detail: ApplicationDetail;
  onServerCopy: (detail: ApplicationDetail) => void;
};

export function NextStepSection({ detail, onServerCopy }: Props) {
  const notify = useNotify();
  const [editing, setEditing] = useState(false);
  const { busy, error, setError, run } = useAsyncAction();
  const step = detail.nextStep;

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const title = String(form.get("title") ?? "").trim();
    const due = String(form.get("dueDate") ?? "").trim();
    if (!title) {
      setError("Describe the next step.");
      return;
    }
    const result = await run(async () => {
      onServerCopy(await applicationsApi.setNextStep(detail.id, title, due || null));
    }, "The next step could not be saved.");
    if (result.ok) {
      setEditing(false);
      notify.success("Next step saved");
    }
  }

  async function markDone() {
    const result = await run(async () => {
      onServerCopy(await applicationsApi.completeNextStep(detail.id));
    }, "Try again.");
    if (result.ok) {
      notify.success("Next step done", "Add the following step when you know it.");
      return;
    }
    notify.error("Not marked as done", result.message);
  }

  return (
    <Section
      title="Next step"
      action={
        editing ? null : (
          <button type="button" className={linkButton} onClick={() => setEditing(true)}>
            {step ? "Edit" : "Add"}
            <span className="sr-only"> next step</span>
          </button>
        )
      }
    >
      {editing ? (
        <form onSubmit={save} className="space-y-2.5" aria-label="Next step">
          <label className="block text-meta text-ink-muted" htmlFor="ns-title">
            What happens next
          </label>
          <input
            id="ns-title"
            name="title"
            autoFocus
            maxLength={200}
            defaultValue={step?.title ?? ""}
            placeholder="e.g. Follow up with the recruiter"
            className={fieldClass}
          />
          <label className="block text-meta text-ink-muted" htmlFor="ns-due">
            Due date
          </label>
          <input
            id="ns-due"
            name="dueDate"
            type="date"
            defaultValue={step?.dueDate ?? ""}
            className={cn(fieldClass, "dark:[color-scheme:dark]")}
          />
          {error ? (
            <p role="alert" className="text-meta text-overdue">
              {error}
            </p>
          ) : null}
          <div className="flex gap-2 pt-1">
            <button type="submit" disabled={busy} className={saveButton}>
              {busy ? <Spinner /> : null}
              Save
            </button>
            <button type="button" className={controlButton} onClick={() => setEditing(false)}>
              Cancel
            </button>
          </div>
        </form>
      ) : step ? (
        <div className="space-y-3">
          <p className="text-ui text-ink">{step.title}</p>
          <div className="flex items-center justify-between gap-3">
            <DueLabel dueDate={step.dueDate} className="text-ui" />
            <button type="button" onClick={markDone} disabled={busy} className={controlButton}>
              {busy ? <Spinner /> : null}
              Mark done
            </button>
          </div>
        </div>
      ) : (
        <p className="text-ui text-ink-muted">
          No next step yet.{" "}
          {detail.isClosed ? "Closed applications don’t need one." : "Add one so this role doesn’t go quiet."}
        </p>
      )}
    </Section>
  );
}
