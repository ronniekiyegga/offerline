"use client";

import { Clock, Link2, SquareKanban } from "lucide-react";
import { useState, type FormEvent } from "react";

import { ApiError, applicationsApi } from "@/lib/applications/api-client";
import {
  ACTIVE_STAGES,
  STAGE_DOT,
  STAGE_LABEL,
  WORK_MODE_LABEL,
  type ActiveStage,
  type ApplicationDetail,
  type ApplicationDraft,
  type WorkMode,
} from "@/lib/applications/types";
import { cn } from "@/lib/utils";

import {
  FieldError,
  Modal,
  ModalActions,
  ModalClose,
  modalField,
  modalHint,
  modalLabel,
  modalPrimaryButton,
  modalSecondaryButton,
} from "./modal";
import { Spinner } from "./primitives";

type Props = {
  open: boolean;
  initialStage: ActiveStage;
  onOpenChange: (open: boolean) => void;
  onCreated: (detail: ApplicationDetail) => void;
};

export function NewApplicationDialog({ open, initialStage, onOpenChange, onCreated }: Props) {
  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      icon={<SquareKanban />}
      title="New application"
      description="Add a role you're tracking. Only you can see it, and every change is kept in its history."
    >
      {open ? <NewApplicationForm key={initialStage} initialStage={initialStage} onCreated={onCreated} /> : null}
    </Modal>
  );
}

function NewApplicationForm({
  initialStage,
  onCreated,
}: {
  initialStage: ActiveStage;
  onCreated: (detail: ApplicationDetail) => void;
}) {
  const [stage, setStage] = useState<ActiveStage>(initialStage);
  const [submitting, setSubmitting] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  const [formError, setFormError] = useState<string | null>(null);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const text = (name: string) => String(form.get(name) ?? "").trim() || undefined;

    const draft: ApplicationDraft = {
      company: text("company") ?? "",
      role: text("role") ?? "",
      jobUrl: text("jobUrl"),
      location: text("location"),
      workMode: (text("workMode") as WorkMode | undefined) ?? undefined,
      stage,
      nextStep: text("nextStep"),
      nextStepDueDate: text("nextStepDueDate"),
      notes: text("notes"),
    };

    const errors: Record<string, string[]> = {};
    if (!draft.company) errors.company = ["Add the company name."];
    if (!draft.role) errors.role = ["Add the role title."];
    if (draft.nextStepDueDate && !draft.nextStep) errors.nextStepDueDate = ["Add a next step before giving it a due date."];
    setFieldErrors(errors);
    setFormError(null);
    if (Object.keys(errors).length) return;

    setSubmitting(true);
    try {
      onCreated(await applicationsApi.create(draft));
    } catch (error) {
      if (error instanceof ApiError) {
        setFieldErrors(error.fieldErrors);
        setFormError(Object.keys(error.fieldErrors).length ? null : error.message);
      } else {
        setFormError("The application could not be saved. Try again.");
      }
      setSubmitting(false);
    }
  }

  const invalid = (name: string) => (fieldErrors[name]?.length ? true : undefined);

  return (
    <form onSubmit={onSubmit} noValidate className="mt-6 space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="na-company" className={modalLabel}>
            Company <span className={modalHint}>(required)</span>
          </label>
          <input
            id="na-company"
            name="company"
            autoFocus
            autoComplete="organization"
            maxLength={120}
            placeholder="e.g. Northwind Labs"
            aria-invalid={invalid("company")}
            aria-describedby="na-company-error"
            className={modalField}
          />
          <FieldError id="na-company-error" messages={fieldErrors.company} />
        </div>
        <div>
          <label htmlFor="na-role" className={modalLabel}>
            Role title <span className={modalHint}>(required)</span>
          </label>
          <input
            id="na-role"
            name="role"
            maxLength={160}
            placeholder="e.g. Full-Stack Engineer"
            aria-invalid={invalid("role")}
            aria-describedby="na-role-error"
            className={modalField}
          />
          <FieldError id="na-role-error" messages={fieldErrors.role} />
        </div>
      </div>

      <div>
        <label htmlFor="na-link" className={modalLabel}>
          Job link
        </label>
        <div className="relative">
          <Link2 aria-hidden className="pointer-events-none absolute top-1/2 left-3 mt-[3px] size-4 -translate-y-1/2 text-modal-placeholder" />
          <input
            id="na-link"
            name="jobUrl"
            type="url"
            inputMode="url"
            placeholder="https://"
            aria-invalid={invalid("jobUrl")}
            aria-describedby="na-link-error"
            className={cn(modalField, "pl-9")}
          />
        </div>
        <FieldError id="na-link-error" messages={fieldErrors.jobUrl} />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="na-location" className={modalLabel}>
            Location
          </label>
          <input id="na-location" name="location" maxLength={120} placeholder="e.g. London" className={modalField} />
        </div>
        <div>
          <label htmlFor="na-mode" className={modalLabel}>
            Work mode
          </label>
          <select id="na-mode" name="workMode" defaultValue="" className={cn(modalField, "h-[38px]")}>
            <option value="">Not set</option>
            {(Object.keys(WORK_MODE_LABEL) as WorkMode[]).map((mode) => (
              <option key={mode} value={mode}>
                {WORK_MODE_LABEL[mode]}
              </option>
            ))}
          </select>
        </div>
      </div>

      <fieldset>
        <legend className={modalLabel}>Stage</legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {ACTIVE_STAGES.map((value) => (
            <label key={value} className="cursor-pointer">
              <input
                type="radio"
                name="stage"
                value={value}
                checked={stage === value}
                onChange={() => setStage(value)}
                className="peer sr-only"
              />
              <span className="inline-flex items-center gap-2 rounded-full border border-white/15 px-3 py-1.5 text-ui text-modal-ink transition-colors peer-checked:border-white peer-checked:bg-white peer-checked:font-medium peer-checked:text-zinc-900 peer-focus-visible:ring-2 peer-focus-visible:ring-white/60">
                <span aria-hidden className={cn("size-1.5 rounded-full", STAGE_DOT[value])} />
                {STAGE_LABEL[value]}
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="na-next" className={modalLabel}>
            Next step
          </label>
          <input id="na-next" name="nextStep" maxLength={200} placeholder="e.g. Follow up with the recruiter" className={modalField} />
        </div>
        <div>
          <label htmlFor="na-due" className={modalLabel}>
            Due date
          </label>
          <input
            id="na-due"
            name="nextStepDueDate"
            type="date"
            aria-invalid={invalid("nextStepDueDate")}
            aria-describedby="na-due-error"
            className={cn(modalField, "h-[38px]")}
          />
          <FieldError id="na-due-error" messages={fieldErrors.nextStepDueDate} />
        </div>
      </div>

      <div>
        <label htmlFor="na-notes" className={modalLabel}>
          Notes
        </label>
        <textarea
          id="na-notes"
          name="notes"
          rows={3}
          maxLength={5000}
          placeholder="Anything worth remembering: who referred you, salary range, what stood out."
          className={cn(modalField, "resize-y")}
        />
      </div>

      <p className="flex items-center gap-2.5 rounded-control border border-white/10 px-3 py-2.5 text-meta text-modal-muted">
        <Clock aria-hidden className="size-4 shrink-0" />
        Starts in {STAGE_LABEL[stage]}. Later stage changes are added to its history automatically.
      </p>

      {formError ? (
        <p role="alert" className="text-meta text-[#ff9aa9]">
          {formError}
        </p>
      ) : null}

      <ModalActions>
        <ModalClose className={modalSecondaryButton}>Cancel</ModalClose>
        <button type="submit" disabled={submitting} className={modalPrimaryButton}>
          {submitting ? <Spinner /> : null}
          Add application
        </button>
      </ModalActions>
    </form>
  );
}
