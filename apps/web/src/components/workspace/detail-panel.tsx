"use client";

import { Menu } from "@base-ui/react/menu";
import { ChevronDown, Link2, Trash2, X } from "lucide-react";
import { useEffect, useRef, useState, type RefObject } from "react";

import { ApiError, applicationsApi } from "@/lib/applications/api-client";
import { formatTimestamp } from "@/lib/applications/dates";
import {
  ACTIVE_STAGES,
  CLOSED_STAGES,
  STAGE_DOT,
  STAGE_LABEL,
  isBackwardMove,
  isClosedStage,
  type ApplicationDetail,
  type Stage,
} from "@/lib/applications/types";
import { type DetailStatus } from "@/lib/applications/use-applications";
import { cn } from "@/lib/utils";

import { DetailsSection } from "./detail-details";
import { HistorySection } from "./detail-history";
import { NextStepSection } from "./detail-next-step";
import { NotesSection } from "./detail-notes";
import { Section } from "./detail-shared";
import { Modal, ModalActions, ModalClose, modalPrimaryButton, modalSecondaryButton } from "./modal";
import {
  CompanyAvatar,
  Spinner,
  StageBadge,
  controlButton,
  focusRing,
  menuItem,
  menuPopup,
} from "./primitives";
import { StageMoveDialog, type PendingMove } from "./stage-move-dialog";
import { useNotify } from "./toasts";

type Props = {
  status: DetailStatus;
  detail: ApplicationDetail | null;
  error: string | null;
  onRetry: () => void;
  onClose: () => void;
  onServerCopy: (detail: ApplicationDetail) => void;
  onDeleted: (id: number) => void;
};

export function DetailPanel({ status, detail, error, onRetry, onClose, onServerCopy, onDeleted }: Props) {
  const headingRef = useRef<HTMLHeadingElement>(null);
  const detailId = detail?.id;

  useEffect(() => {
    if (detailId !== undefined) headingRef.current?.focus();
  }, [detailId]);

  return (
    <aside
      aria-label="Application details"
      onKeyDown={(event) => {
        if (event.key === "Escape" && event.currentTarget.contains(event.target as Node)) onClose();
      }}
      className="fixed inset-0 z-40 flex flex-col bg-panel text-ink lg:absolute lg:inset-y-0 lg:right-0 lg:left-auto lg:w-[420px] lg:border-l lg:border-panel-edge lg:shadow-[-24px_0_60px_rgb(0_0_0/0.35)]"
    >
      {status === "error" ? (
        <PanelMessage onClose={onClose} title="This application isn’t available" body={error ?? ""} onRetry={onRetry} />
      ) : !detail ? (
        <PanelLoading onClose={onClose} />
      ) : (
        <PanelBody
          key={detail.id}
          detail={detail}
          headingRef={headingRef}
          onClose={onClose}
          onServerCopy={onServerCopy}
          onDeleted={onDeleted}
        />
      )}
    </aside>
  );
}

function CloseButton({ onClose }: { onClose: () => void }) {
  return (
    <button type="button" onClick={onClose} aria-label="Close details" className={cn("grid size-8 place-items-center rounded-control text-ink-muted hover:bg-canvas hover:text-ink", focusRing)}>
      <X className="size-4" />
    </button>
  );
}

function PanelLoading({ onClose }: { onClose: () => void }) {
  return (
    <div className="flex flex-1 flex-col">
      <div className="flex justify-end px-[18px] pt-4">
        <CloseButton onClose={onClose} />
      </div>
      <div className="flex flex-1 items-center justify-center gap-2 text-ui text-ink-muted">
        <Spinner />
        Loading application…
      </div>
    </div>
  );
}

function PanelMessage({
  onClose,
  title,
  body,
  onRetry,
}: {
  onClose: () => void;
  title: string;
  body: string;
  onRetry: () => void;
}) {
  return (
    <div className="flex flex-1 flex-col">
      <div className="flex justify-end px-[18px] pt-4">
        <CloseButton onClose={onClose} />
      </div>
      <div className="flex flex-1 flex-col items-center justify-center gap-3 px-8 text-center" role="alert">
        <h2 className="text-title text-ink">{title}</h2>
        <p className="text-ui text-ink-muted">{body}</p>
        <button type="button" onClick={onRetry} className={controlButton}>
          Try again
        </button>
      </div>
    </div>
  );
}

type BodyProps = {
  detail: ApplicationDetail;
  headingRef: RefObject<HTMLHeadingElement | null>;
  onClose: () => void;
  onServerCopy: (detail: ApplicationDetail) => void;
  onDeleted: (id: number) => void;
};

function PanelBody({ detail, headingRef, onClose, onServerCopy, onDeleted }: BodyProps) {
  const notify = useNotify();
  const [pendingMove, setPendingMove] = useState<PendingMove | null>(null);
  const [moving, setMoving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  async function moveTo(stage: Stage, reason?: string) {
    setMoving(true);
    try {
      const updated = await applicationsApi.changeStage(detail.id, stage, reason || undefined, detail.stage);
      onServerCopy(updated);
      setPendingMove(null);
      notify.success(`Moved to ${STAGE_LABEL[stage]}`, `${detail.company} · ${detail.role}`);
    } catch (error) {
      notify.error("Stage not changed", error instanceof ApiError ? error.message : "Try again.");
    } finally {
      setMoving(false);
    }
  }

  function requestMove(stage: Stage) {
    if (isBackwardMove(detail.stage, stage) || isClosedStage(stage)) {
      setPendingMove({ company: detail.company, from: detail.stage, to: stage });
      return;
    }
    void moveTo(stage);
  }

  async function remove() {
    setDeleting(true);
    try {
      await applicationsApi.remove(detail.id);
      setConfirmDelete(false);
      onDeleted(detail.id);
      notify.success("Application deleted", `${detail.company} · ${detail.role}`);
    } catch (error) {
      notify.error("Not deleted", error instanceof ApiError ? error.message : "Try again.");
      setDeleting(false);
    }
  }

  return (
    <>
      <div className="flex-1 overflow-y-auto">
        <header className="border-b border-line px-[18px] pt-4 pb-5">
          <div className="flex items-center gap-2.5">
            <CompanyAvatar company={detail.company} size="md" />
            <span className="truncate text-ui text-ink-muted">{detail.company}</span>
            <span className="ml-auto">
              <CloseButton onClose={onClose} />
            </span>
          </div>
          <h2 ref={headingRef} tabIndex={-1} className="mt-3 text-title text-ink outline-none">
            {detail.role}
          </h2>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
            <StageBadge stage={detail.stage} />
            {detail.jobUrl ? (
              <a
                href={detail.jobUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={cn("inline-flex items-center gap-1.5 rounded text-ui text-due-today hover:underline", focusRing)}
              >
                <Link2 aria-hidden className="size-4" />
                View job link
                <span className="sr-only">(opens in a new tab)</span>
              </a>
            ) : null}
          </div>
        </header>

        <Section
          title="Stage"
          action={
            <Menu.Root>
              <Menu.Trigger className={controlButton} disabled={moving}>
                {moving ? <Spinner /> : null}
                Move to stage
                <ChevronDown aria-hidden />
              </Menu.Trigger>
              <Menu.Portal>
                <Menu.Positioner sideOffset={6} align="end" className="z-50">
                  <Menu.Popup className={menuPopup}>
                    <Menu.Group>
                      <Menu.GroupLabel className="px-2.5 py-1 text-caption text-ink-muted">Pipeline</Menu.GroupLabel>
                      {ACTIVE_STAGES.filter((stage) => stage !== detail.stage).map((stage) => (
                        <Menu.Item key={stage} className={menuItem} onClick={() => requestMove(stage)}>
                          <span aria-hidden className={cn("size-1.5 rounded-full", STAGE_DOT[stage])} />
                          {STAGE_LABEL[stage]}
                        </Menu.Item>
                      ))}
                    </Menu.Group>
                    <Menu.Separator className="my-1 h-px bg-line" />
                    <Menu.Group>
                      <Menu.GroupLabel className="px-2.5 py-1 text-caption text-ink-muted">Close as</Menu.GroupLabel>
                      {CLOSED_STAGES.filter((stage) => stage !== detail.stage).map((stage) => (
                        <Menu.Item key={stage} className={menuItem} onClick={() => requestMove(stage)}>
                          <span aria-hidden className={cn("size-1.5 rounded-full", STAGE_DOT[stage])} />
                          {STAGE_LABEL[stage]}
                        </Menu.Item>
                      ))}
                    </Menu.Group>
                  </Menu.Popup>
                </Menu.Positioner>
              </Menu.Portal>
            </Menu.Root>
          }
        >
          <p className="text-meta text-ink-muted">
            {detail.isClosed
              ? "Closed. Move it back to a pipeline stage to reopen it."
              : `In ${STAGE_LABEL[detail.stage]} since ${formatTimestamp(detail.stageChangedAt)}.`}
          </p>
        </Section>

        <NextStepSection detail={detail} onServerCopy={onServerCopy} />
        <NotesSection detail={detail} onServerCopy={onServerCopy} />
        <DetailsSection detail={detail} onServerCopy={onServerCopy} />
        <HistorySection history={detail.history} />

        <div className="px-[18px] py-5">
          <button
            type="button"
            onClick={() => setConfirmDelete(true)}
            className={cn("inline-flex items-center gap-1.5 rounded text-ui text-overdue hover:underline", focusRing)}
          >
            <Trash2 aria-hidden className="size-3.5" />
            Delete application
          </button>
        </div>
      </div>

      <StageMoveDialog
        move={pendingMove}
        onCancel={() => setPendingMove(null)}
        onConfirm={async (reason) => {
          if (!pendingMove) return;
          await moveTo(pendingMove.to, reason);
        }}
      />

      <Modal
        open={confirmDelete}
        onOpenChange={setConfirmDelete}
        icon={<Trash2 />}
        title={`Delete ${detail.company}?`}
        description="This removes the application, its next steps and its history. It can’t be undone."
      >
        <ModalActions>
          <ModalClose className={modalSecondaryButton}>Cancel</ModalClose>
          <button
            type="button"
            onClick={remove}
            disabled={deleting}
            className={cn(modalPrimaryButton, "bg-[#ff9aa9] hover:bg-[#ffb3be]")}
          >
            {deleting ? <Spinner /> : null}
            Delete application
          </button>
        </ModalActions>
      </Modal>
    </>
  );
}
