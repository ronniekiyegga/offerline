"use client";

import { ArrowRight, Undo2, Archive } from "lucide-react";
import { useState, type FormEvent } from "react";

import { STAGE_LABEL, isBackwardMove, isClosedStage, type Stage } from "@/lib/applications/types";

import { Modal, ModalActions, ModalClose, modalField, modalHint, modalLabel, modalPrimaryButton, modalSecondaryButton } from "./modal";
import { Spinner, StageBadge } from "./primitives";

export type PendingMove = { company: string; from: Stage; to: Stage };

type Props = {
  move: PendingMove | null;
  onCancel: () => void;
  onConfirm: (reason: string) => Promise<void>;
};

export function StageMoveDialog({ move, onCancel, onConfirm }: Props) {
  const backward = move ? isBackwardMove(move.from, move.to) : false;
  const title = !move
    ? ""
    : backward
      ? `Move ${move.company} back to ${STAGE_LABEL[move.to]}?`
      : `Close as ${STAGE_LABEL[move.to]}?`;

  return (
    <Modal
      open={move !== null}
      onOpenChange={(open) => (!open ? onCancel() : undefined)}
      icon={backward ? <Undo2 /> : <Archive />}
      title={title}
      description={
        backward
          ? "Moving to an earlier stage needs a short reason, so the history still makes sense later."
          : "Closed applications leave the pipeline but keep their full history. A note helps you remember why."
      }
    >
      {move ? <MoveForm key={`${move.from}-${move.to}`} move={move} required={backward} onConfirm={onConfirm} /> : null}
    </Modal>
  );
}

function MoveForm({ move, required, onConfirm }: { move: PendingMove; required: boolean; onConfirm: (reason: string) => Promise<void> }) {
  const [reason, setReason] = useState("");
  const [saving, setSaving] = useState(false);
  const trimmed = reason.trim();

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (required && !trimmed) return;
    setSaving(true);
    try {
      await onConfirm(trimmed);
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submit} className="mt-6">
      <div className="flex items-center gap-3">
        <StageBadge stage={move.from} />
        <ArrowRight aria-hidden className="size-4 text-modal-placeholder" />
        <span className="inline-flex items-center rounded-chip bg-white px-2 py-0.5 text-meta font-medium text-zinc-900">
          {STAGE_LABEL[move.to]}
        </span>
      </div>

      <label htmlFor="move-reason" className={`${modalLabel} mt-6`}>
        {required ? "Reason" : "Note"} <span className={modalHint}>{required ? "(required)" : "(optional)"}</span>
      </label>
      <textarea
        id="move-reason"
        autoFocus
        rows={3}
        maxLength={500}
        value={reason}
        onChange={(event) => setReason(event.target.value)}
        aria-required={required}
        placeholder={
          required
            ? "e.g. Take-home was cancelled. The recruiter is rescheduling the screening call."
            : "e.g. Went with another candidate; worth reapplying next year."
        }
        className={`${modalField} resize-y`}
      />

      <div className="mt-4 rounded-control border border-white/10 px-3.5 py-3">
        <p className="text-caption text-modal-placeholder">Will be added to history</p>
        <p className="mt-1 text-ui text-modal-ink">
          Stage changed: {STAGE_LABEL[move.from]} → {STAGE_LABEL[move.to]} · Today
        </p>
        <p className="mt-0.5 text-meta text-modal-muted">
          {trimmed
            ? `${required ? "Reason" : "Note"}: ${trimmed}`
            : required
              ? "Reason: add one above to continue."
              : isClosedStage(move.to)
                ? "No note added."
                : null}
        </p>
      </div>

      <ModalActions>
        <ModalClose className={modalSecondaryButton}>Cancel</ModalClose>
        <button type="submit" disabled={saving || (required && !trimmed)} className={modalPrimaryButton}>
          {saving ? <Spinner /> : null}
          Move to {STAGE_LABEL[move.to]}
        </button>
      </ModalActions>
    </form>
  );
}
