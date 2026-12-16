"use client";

import { useState, type FormEvent } from "react";

import { applicationsApi } from "@/lib/applications/api-client";
import type { ApplicationDetail } from "@/lib/applications/types";
import { cn } from "@/lib/utils";

import { fieldClass, linkButton, saveButton, Section, useAsyncAction } from "./detail-shared";
import { controlButton, Spinner } from "./primitives";
import { useNotify } from "./toasts";

type Props = {
  detail: ApplicationDetail;
  onServerCopy: (detail: ApplicationDetail) => void;
};

export function NotesSection({ detail, onServerCopy }: Props) {
  const notify = useNotify();
  const [editing, setEditing] = useState(false);
  const { busy, error, run } = useAsyncAction();

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const notes = String(new FormData(event.currentTarget).get("notes") ?? "");
    const result = await run(async () => {
      onServerCopy(await applicationsApi.update(detail.id, { notes: notes.trim() ? notes : null }));
    }, "The notes could not be saved.");
    if (result.ok) {
      setEditing(false);
      notify.success("Notes saved");
    }
  }

  return (
    <Section
      title="Notes"
      action={
        editing ? null : (
          <button type="button" className={linkButton} onClick={() => setEditing(true)}>
            Edit<span className="sr-only"> notes</span>
          </button>
        )
      }
    >
      {editing ? (
        <form onSubmit={save} className="space-y-2.5" aria-label="Notes">
          <label htmlFor="notes-text" className="sr-only">
            Notes
          </label>
          <textarea
            id="notes-text"
            name="notes"
            autoFocus
            rows={5}
            maxLength={5000}
            defaultValue={detail.notes ?? ""}
            className={cn(fieldClass, "resize-y")}
          />
          {error ? (
            <p role="alert" className="text-meta text-overdue">
              {error}
            </p>
          ) : null}
          <div className="flex gap-2">
            <button type="submit" disabled={busy} className={saveButton}>
              {busy ? <Spinner /> : null}
              Save
            </button>
            <button type="button" className={controlButton} onClick={() => setEditing(false)}>
              Cancel
            </button>
          </div>
        </form>
      ) : detail.notes ? (
        <p className="text-ui whitespace-pre-wrap text-ink-nav">{detail.notes}</p>
      ) : (
        <p className="text-ui text-ink-muted">No notes yet.</p>
      )}
    </Section>
  );
}
