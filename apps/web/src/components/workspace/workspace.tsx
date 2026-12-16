"use client";

import { Dialog } from "@base-ui/react/dialog";
import { Menu as MenuIcon, Plus, SearchX, TriangleAlert } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";

import { ApiError, applicationsApi, authApi, onUnauthorized, type SessionUser } from "@/lib/applications/api-client";
import { filterApplications, needsAttention, sortApplications } from "@/lib/applications/filters";
import { isBackwardMove, isClosedStage, ACTIVE_STAGES, CLOSED_STAGES, type ActiveStage, type ApplicationDetail, type Stage } from "@/lib/applications/types";
import { useApplicationDetail, useApplications } from "@/lib/applications/use-applications";
import { useWorkspaceParams, type WorkspaceView } from "@/lib/applications/use-workspace-params";
import { cn } from "@/lib/utils";

import { BoardView } from "./board-view";
import { DetailPanel } from "./detail-panel";
import { HistoryView } from "./history-view";
import { ListView } from "./list-view";
import { CsvDialog } from "./csv-dialog";
import { NewApplicationDialog } from "./new-application-dialog";
import { controlButton, focusRing, primaryButton } from "./primitives";
import { BrandMark, Sidebar } from "./sidebar";
import { TodayView } from "./today-view";
import { StageMoveDialog } from "./stage-move-dialog";
import { useNotify } from "./toasts";
import { Toolbar, WorkspaceHeader } from "./toolbar";

const TITLES: Record<WorkspaceView, string> = { pipeline: "Pipeline", today: "Today", closed: "Closed", history: "History" };

export function Workspace() {
  const notify = useNotify();
  const { params, update } = useWorkspaceParams();
  const apps = useApplications();
  const detail = useApplicationDetail(params.selectedId);
  const [user, setUser] = useState<SessionUser | null>(null);
  const [navOpen, setNavOpen] = useState(false);
  const [csvMode, setCsvMode] = useState<"import" | "export" | null>(null);
  const [newStage, setNewStage] = useState<ActiveStage | null>(null);
  const [historyKey, setHistoryKey] = useState(0);
  const [pendingMove, setPendingMove] = useState<{ id: number; company: string; from: Stage; to: Stage } | null>(null);
  const moving = useRef(false);
  const [query, setQuery] = useState(params.query);
  const searchRef = useRef<HTMLInputElement>(null);
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    onUnauthorized(() => {
      const next = `${pathname}${window.location.search}`;
      router.replace(`/sign-in?next=${encodeURIComponent(next)}`);
    });
    return () => onUnauthorized(null);
  }, [pathname, router]);

  useEffect(() => {
    authApi.me().then(setUser).catch(() => setUser(null));
  }, []);

  useEffect(() => {
    if (query === params.query) return;
    const debounceId = setTimeout(() => update({ query }), 200);
    return () => clearTimeout(debounceId);
  }, [query, params.query, update]);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        if (window.matchMedia("(min-width: 1024px)").matches) searchRef.current?.focus();
        else setNavOpen(true);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const closedView = params.view === "closed";
  const columns: readonly Stage[] = closedView ? CLOSED_STAGES : ACTIVE_STAGES;

  const visible = useMemo(() => {
    const filtered = filterApplications(apps.items, {
      closed: closedView,
      query: params.query,
      stages: params.stages.filter((stage) => (columns as readonly string[]).includes(stage)),
      flags: params.flags,
    });
    return sortApplications(filtered, params.sort);
  }, [apps.items, closedView, params.query, params.stages, params.flags, params.sort, columns]);

  const attention = useMemo(() => needsAttention(apps.items), [apps.items]);
  const activeCount = apps.items.filter((application) => !application.isClosed).length;
  const ready = apps.status === "ready" || apps.items.length > 0;
  const counts: Record<WorkspaceView, number | null> = {
    today: ready ? attention.overdue.length + attention.dueToday.length : null,
    pipeline: ready ? activeCount : null,
    closed: ready ? apps.items.length - activeCount : null,
    history: null,
  };

  function open(id: number) {
    update({ selectedId: id });
  }

  function navigate(view: WorkspaceView) {
    update({ view, stages: [], flags: [], selectedId: null });
    setNavOpen(false);
  }

  function onServerCopy(copy: ApplicationDetail) {
    apps.applyServerCopy(copy);
    detail.setDetail(copy);
    setHistoryKey((key) => key + 1);
  }

  async function moveApplication(id: number, stage: Stage, reason?: string) {
    if (moving.current) return;
    moving.current = true;
    try {
      const copy = await applicationsApi.changeStage(id, stage, reason, pendingMove?.id === id ? pendingMove.from : apps.items.find((item) => item.id === id)?.stage);
      apps.applyServerCopy(copy);
      if (params.selectedId === id) detail.setDetail(copy);
      setHistoryKey((key) => key + 1);
      setPendingMove(null);
      notify.success("Application moved", copy.company);
    } catch (error) {
      notify.error("Application couldn’t be moved", error instanceof ApiError ? error.message : "Try again.");
      if (error instanceof ApiError && error.status === 409) apps.reload();
    } finally {
      moving.current = false;
    }
  }

  function requestMove(id: number, stage: Stage) {
    const app = apps.items.find((item) => item.id === id);
    if (!app || moving.current || pendingMove) return;
    if (isBackwardMove(app.stage, stage) || isClosedStage(stage)) {
      setPendingMove({ id, company: app.company, from: app.stage, to: stage });
    } else {
      void moveApplication(id, stage);
    }
  }

  async function signOut() {
    try {
      await authApi.signOut();
    } finally {
      router.replace("/sign-in");
      router.refresh();
    }
  }

  const sidebar = (
    <Sidebar
      view={params.view}
      counts={counts}
      query={query}
      searchRef={searchRef}
      user={user}
      onQueryChange={(nextQuery) => {
        setQuery(nextQuery);
        if (params.view === "history" || params.view === "today") update({ view: "pipeline" });
      }}
      onNavigate={navigate}
      onSignOut={signOut}
      onCsv={(mode) => { setNavOpen(false); setCsvMode(mode); }}
    />
  );

  const filtersActive = params.query !== "" || params.stages.length > 0 || params.flags.length > 0;
  const summary =
    params.view === "pipeline"
      ? ready ? `${activeCount} active · ${apps.items.filter((application) => application.stage === "OFFER").length} offer` : null
      : params.view === "closed"
        ? ready ? `${apps.items.length - activeCount} closed` : null
        : null;

  let content: React.ReactNode;
  if (params.view === "history") {
    content = <HistoryView refreshKey={historyKey} onOpen={open} />;
  } else if (apps.status === "loading" && apps.items.length === 0) {
    content = <BoardSkeleton />;
  } else if (apps.status === "error" && apps.items.length === 0) {
    content = (
      <EmptyState
        icon={<TriangleAlert />}
        title="Your applications couldn’t be loaded"
        body={apps.error}
        action={
          <button type="button" onClick={() => apps.reload()} className={controlButton}>
            Try again
          </button>
        }
        role="alert"
      />
    );
  } else if (apps.items.length === 0) {
    content = (
      <EmptyState
        title="Track your first application"
        body="Add a role you're interested in. Offerline keeps its stage, next step and history together."
        action={
          <button type="button" onClick={() => setNewStage("SAVED")} className={primaryButton}>
            <Plus aria-hidden />
            Add application
          </button>
        }
      />
    );
  } else if (params.view === "today") {
    content = <TodayView applications={apps.items} selectedId={params.selectedId} onOpen={open} />;
  } else if (visible.length === 0 && filtersActive) {
    content = (
      <EmptyState
        icon={<SearchX />}
        title={params.query ? `No applications match “${params.query}”` : "No applications match these filters"}
        body="Try a different search, or clear the filters."
        action={
          <button
            type="button"
            className={controlButton}
            onClick={() => {
              setQuery("");
              update({ query: "", stages: [], flags: [] });
            }}
          >
            Clear search and filters
          </button>
        }
      />
    );
  } else if (params.layout === "list") {
    content =
      visible.length === 0 ? (
        <EmptyState title={closedView ? "No closed applications" : "No active applications"} body={closedView ? "Applications you accept, are rejected from or withdraw land here." : "Reopen a closed application or add a new one."} />
      ) : (
        <div className="flex min-h-0 flex-1 flex-col pt-3">
          <ListView applications={visible} selectedId={params.selectedId} onOpen={open} caption={closedView ? "Closed applications" : "Active applications"} />
        </div>
      );
  } else {
    const shownColumns = params.stages.length
      ? columns.filter((stage) => params.stages.includes(stage))
      : columns;
    content = (
      <div className="flex min-h-0 flex-1 flex-col pt-3">
        <BoardView stages={shownColumns} applications={visible} selectedId={params.selectedId} onOpen={open} onAdd={setNewStage} onMove={requestMove} />
      </div>
    );
  }

  const showToolbar = params.view === "pipeline" || params.view === "closed";

  return (
    <div className="font-app flex h-dvh bg-canvas p-0 text-ink lg:p-3">
      <div className="flex min-w-0 flex-1 overflow-hidden bg-shell dark:bg-canvas">
        <aside className="hidden w-[232px] shrink-0 lg:block" aria-label="Sidebar">
          {sidebar}
        </aside>

        <main className="relative flex min-w-0 flex-1 flex-col overflow-hidden bg-panel lg:my-2 lg:mr-2 lg:rounded-panel lg:border lg:border-panel-edge">
          <WorkspaceHeader
            title={TITLES[params.view]}
            summary={summary}
            layout={params.view === "pipeline" || params.view === "closed" ? params.layout : null}
            onLayoutChange={(layout) => update({ layout })}
            onAdd={() => setNewStage("SAVED")}
            leading={
              <>
                <button
                  type="button"
                  onClick={() => setNavOpen(true)}
                  aria-label="Open menu"
                  className={cn("grid size-9 place-items-center rounded-control border border-edge bg-panel text-ink-nav lg:hidden", focusRing)}
                >
                  <MenuIcon className="size-4" />
                </button>
                <span className="lg:hidden">
                  <BrandMark />
                </span>
              </>
            }
          />
          {showToolbar ? (
            <Toolbar
              closed={closedView}
              stages={columns}
              selectedStages={params.stages}
              flags={params.flags}
              sort={params.sort}
              overdueCount={attention.overdue.length}
              onClosedChange={(closed) => navigate(closed ? "closed" : "pipeline")}
              onStagesChange={(stages) => update({ stages })}
              onFlagsChange={(flags) => update({ flags })}
              onSortChange={(sort) => update({ sort })}
              onClearFilters={() => update({ stages: [], flags: [] })}
            />
          ) : null}
          {apps.status === "error" && apps.items.length > 0 ? (
            <p role="alert" className="mx-3 mt-3 flex items-center gap-2 rounded-control border border-overdue/40 px-3 py-2 text-meta text-ink-nav sm:mx-4">
              <TriangleAlert aria-hidden className="size-3.5 text-overdue" />
              {apps.error}
              <button type="button" onClick={() => apps.reload()} className="ml-auto underline">
                Retry
              </button>
            </p>
          ) : null}
          <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">{content}</div>
          {showToolbar && apps.status === "ready" && apps.items.length > 0 ? (
            <footer className="flex min-h-[42px] shrink-0 items-center gap-4 border-t border-line px-3 py-2.5 text-meta sm:px-[18px]">
              <button type="button" onClick={() => setNewStage("SAVED")} className={cn("text-ink", focusRing)}>+ Add application</button>
              <span className="text-ink-muted">{visible.length} {visible.length === 1 ? "application" : "applications"}</span>
              <span className="text-ink-muted">{params.stages.length || columns.length} stages</span>
            </footer>
          ) : null}

          {params.selectedId !== null ? (
            <DetailPanel
              status={detail.status}
              detail={detail.detail}
              error={detail.error}
              onRetry={() => detail.reload()}
              onClose={() => update({ selectedId: null })}
              onServerCopy={onServerCopy}
              onDeleted={(id) => {
                apps.removeLocally(id);
                setHistoryKey((key) => key + 1);
                update({ selectedId: null });
              }}
            />
          ) : null}
        </main>
      </div>

      <Dialog.Root open={navOpen} onOpenChange={setNavOpen}>
        <Dialog.Portal>
          <Dialog.Backdrop className="fixed inset-0 z-50 bg-black/50 lg:hidden" />
          <Dialog.Popup className="font-app fixed inset-y-0 left-0 z-50 w-[min(300px,86vw)] border-r border-shell-edge bg-shell outline-none lg:hidden">
            <Dialog.Title className="sr-only">Menu</Dialog.Title>
            {sidebar}
          </Dialog.Popup>
        </Dialog.Portal>
      </Dialog.Root>

      <StageMoveDialog
        move={pendingMove}
        onCancel={() => setPendingMove(null)}
        onConfirm={(reason) => pendingMove ? moveApplication(pendingMove.id, pendingMove.to, reason) : Promise.resolve()}
      />
      {csvMode && <CsvDialog mode={csvMode} onClose={() => setCsvMode(null)} onImported={(count) => {
        apps.reload();
        setHistoryKey((key) => key + 1);
        notify.success("Import complete", `${count} applications added`);
      }} />}
      <NewApplicationDialog
        open={newStage !== null}
        initialStage={newStage ?? "SAVED"}
        onOpenChange={(open) => (!open ? setNewStage(null) : undefined)}
        onCreated={(created) => {
          apps.applyServerCopy(created);
          setNewStage(null);
          setHistoryKey((key) => key + 1);
          notify.success("Application added", `${created.company} · ${created.role}`);
          update({ view: "pipeline", selectedId: created.id, stages: [], flags: [] });
        }}
      />
    </div>
  );
}

function EmptyState({
  icon,
  title,
  body,
  action,
  role,
}: {
  icon?: React.ReactNode;
  title: string;
  body?: string | null;
  action?: React.ReactNode;
  role?: "alert";
}) {
  return (
    <div className="grid flex-1 place-items-center px-6 py-12 text-center" role={role}>
      <div className="max-w-sm">
        {icon ? <span className="mx-auto grid size-10 place-items-center rounded-full bg-chip text-ink-muted [&_svg]:size-5">{icon}</span> : null}
        <p className="mt-3 text-heading text-ink">{title}</p>
        {body ? <p className="mt-1 text-ui text-ink-muted">{body}</p> : null}
        {action ? <div className="mt-4 flex justify-center">{action}</div> : null}
      </div>
    </div>
  );
}

function BoardSkeleton() {
  return (
    <div className="flex flex-1 gap-2.5 overflow-hidden p-3 sm:p-4" aria-busy="true">
      {[0, 1, 2, 3, 4].map((skeleton) => (
        <div key={skeleton} className="w-[min(300px,82vw)] shrink-0 space-y-2 rounded-panel bg-column p-2 lg:w-auto lg:flex-1">
          <div className="h-6 w-24 animate-pulse rounded-chip bg-chip" />
          <div className="h-28 animate-pulse rounded-card bg-raised" />
          <div className="h-28 animate-pulse rounded-card bg-raised opacity-60" />
        </div>
      ))}
      <span className="sr-only">Loading applications</span>
    </div>
  );
}
