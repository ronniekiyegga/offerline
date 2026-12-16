"use client";

import { useState, type FormEvent } from "react";

import { applicationsApi } from "@/lib/applications/api-client";
import { formatTimestamp } from "@/lib/applications/dates";
import {
  WORK_MODE_LABEL,
  type ApplicationDetail,
  type ApplicationPatch,
  type WorkMode,
} from "@/lib/applications/types";
import { cn } from "@/lib/utils";

import { fieldClass, linkButton, saveButton, Section, useAsyncAction } from "./detail-shared";
import { controlButton, Spinner } from "./primitives";
import { useNotify } from "./toasts";

type Props = {
  detail: ApplicationDetail;
  onServerCopy: (detail: ApplicationDetail) => void;
};

function parseWorkMode(value: string): WorkMode | null {
  if (value === "REMOTE" || value === "HYBRID" || value === "ONSITE") return value;
  return null;
}

export function DetailsSection({ detail, onServerCopy }: Props) {
  const notify = useNotify();
  const [editing, setEditing] = useState(false);
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const { busy, run } = useAsyncAction();

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const text = (name: string) => String(form.get(name) ?? "").trim();
    const patch: ApplicationPatch = {
      company: text("company"),
      role: text("role"),
      jobUrl: text("jobUrl") || null,
      location: text("location") || null,
      workMode: parseWorkMode(text("workMode")),
    };

    const local: Record<string, string[]> = {};
    if (!patch.company) local.company = ["Add the company name."];
    if (!patch.role) local.role = ["Add the role title."];
    setErrors(local);
    if (Object.keys(local).length > 0) return;

    const result = await run(async () => {
      onServerCopy(await applicationsApi.update(detail.id, patch));
    }, "The details could not be saved.");

    if (!result.ok) {
      setErrors({
        ...result.fieldErrors,
        form: Object.keys(result.fieldErrors).length > 0 ? [] : [result.message],
      });
      return;
    }

    setEditing(false);
    notify.success("Details saved");
  }

  const fieldError = (name: string) =>
    errors[name]?.[0] ? (
      <p id={`d-${name}-error`} className="text-meta text-overdue">
        {errors[name][0]}
      </p>
    ) : null;

  return (
    <Section
      title="Details"
      action={
        editing ? null : (
          <button type="button" className={linkButton} onClick={() => setEditing(true)}>
            Edit<span className="sr-only"> details</span>
          </button>
        )
      }
    >
      {editing ? (
        <form onSubmit={save} noValidate className="space-y-2.5" aria-label="Details">
          {(
            [
              ["company", "Company", detail.company, 120],
              ["role", "Role title", detail.role, 160],
              ["jobUrl", "Job link", detail.jobUrl ?? "", 2048],
              ["location", "Location", detail.location ?? "", 120],
            ] as const
          ).map(([name, label, value, max]) => (
            <div key={name}>
              <label htmlFor={`d-${name}`} className="block text-meta text-ink-muted">
                {label}
              </label>
              <input
                id={`d-${name}`}
                name={name}
                defaultValue={value}
                maxLength={max}
                type={name === "jobUrl" ? "url" : "text"}
                aria-invalid={errors[name]?.length ? true : undefined}
                aria-describedby={`d-${name}-error`}
                className={cn(fieldClass, "mt-1")}
              />
              {fieldError(name)}
            </div>
          ))}
          <div>
            <label htmlFor="d-workMode" className="block text-meta text-ink-muted">
              Work mode
            </label>
            <select
              id="d-workMode"
              name="workMode"
              defaultValue={detail.workMode ?? ""}
              className={cn(fieldClass, "mt-1")}
            >
              <option value="">Not set</option>
              {(Object.keys(WORK_MODE_LABEL) as WorkMode[]).map((mode) => (
                <option key={mode} value={mode}>
                  {WORK_MODE_LABEL[mode]}
                </option>
              ))}
            </select>
          </div>
          {errors.form?.[0] ? (
            <p role="alert" className="text-meta text-overdue">
              {errors.form[0]}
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
      ) : (
        <dl className="grid grid-cols-[96px_1fr] gap-y-2 text-ui">
          <dt className="text-ink-muted">Location</dt>
          <dd className="text-ink-nav">{detail.location ?? "—"}</dd>
          <dt className="text-ink-muted">Work mode</dt>
          <dd className="text-ink-nav">{detail.workMode ? WORK_MODE_LABEL[detail.workMode] : "—"}</dd>
          <dt className="text-ink-muted">Added</dt>
          <dd className="text-ink-nav">{formatTimestamp(detail.createdAt)}</dd>
        </dl>
      )}
    </Section>
  );
}
