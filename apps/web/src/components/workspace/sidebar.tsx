"use client";

import navigationStyles from "./navigation.module.css";

import { Menu } from "@base-ui/react/menu";
import { LogOut } from "lucide-react";
import type { ReactNode, RefObject } from "react";

import type { SessionUser } from "@/lib/applications/api-client";
import type { WorkspaceView } from "@/lib/applications/use-workspace-params";
import { cn } from "@/lib/utils";

import { focusRing, menuItem, menuPopup } from "./primitives";
import { DesignIcon } from "./design-icon";

type Props = {
  view: WorkspaceView;
  counts: Record<WorkspaceView, number | null>;
  query: string;
  searchRef: RefObject<HTMLInputElement | null>;
  user: SessionUser | null;
  onQueryChange: (query: string) => void;
  onNavigate: (view: WorkspaceView) => void;
  onSignOut: () => void;
  onCsv?: (mode: "import" | "export") => void;
};

const NAV: { view: WorkspaceView; label: string; icon: ReactNode }[] = [
  { view: "today", label: "Today", icon: <DesignIcon name="today" /> },
  { view: "pipeline", label: "Pipeline", icon: <DesignIcon name="pipeline" /> },
  { view: "closed", label: "Closed", icon: <DesignIcon name="closed" /> },
  { view: "history", label: "History", icon: <DesignIcon name="history" /> },
];

export function BrandMark() {
  return (
    <span aria-hidden className="relative block size-[30px] shrink-0 rounded-[8px] bg-[linear-gradient(225deg,#ac32e4_0%,#7918f2_48%,#4801ff_100%)]">
      <span className="absolute top-2 left-1.5 size-[13px] rounded-full border-2 border-white" />
      <span className="absolute top-[13px] left-5 size-1 rounded-full bg-white" />
    </span>
  );
}

export function Sidebar({ view, counts, query, searchRef, user, onQueryChange, onNavigate, onSignOut, onCsv }: Props) {
  return (
    <div className="flex h-full flex-col gap-[14px] py-3">
      <div className="mx-2.5 flex items-center gap-[9px] rounded-card bg-[#fafafa] p-2 dark:bg-[#181819]">
        <BrandMark />
        <span className="min-w-0">
          <span className="block text-[13.5px] leading-[18.9px] font-semibold text-ink">Offerline</span>
          <span className="block text-caption text-ink-muted">Personal workspace</span>
        </span>
        <span className="ml-auto"><DesignIcon name="chevrons" /></span>
      </div>

      <label className="relative mx-2.5 block">
        <span className="sr-only">Search applications</span>
        <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2"><DesignIcon name="search" /></span>
        <input
          ref={searchRef}
          type="search"
          value={query}
          onChange={(event) => onQueryChange(event.target.value)}
          placeholder="Search"
          className="h-9 w-full rounded-[4px] border border-transparent bg-chip pr-10 pl-8 text-ui text-ink placeholder:text-ink-muted outline-none focus-visible:border-brand focus-visible:ring-2 focus-visible:ring-brand/30"
        />
        <kbd aria-hidden className="absolute top-1/2 right-2 -translate-y-1/2 rounded-tag bg-chip px-1.5 font-app text-[10.5px] text-ink-muted">
          <span className="inline-flex items-center"><DesignIcon name="command" />K</span>
        </kbd>
      </label>

      <nav aria-label="Workspace">
        <ul className="space-y-2">
          {NAV.map((item) => {
            const active = item.view === view;
            const count = counts[item.view];
            return (
              <li key={item.view}>
                <button
                  type="button"
                  onClick={() => onNavigate(item.view)}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    navigationStyles.link,
                    "flex min-h-9 w-full items-center gap-2 border-l-4 border-transparent py-2 pr-6 pl-5 text-nav text-ink-nav transition-colors hover:bg-chip hover:text-ink",
                    active && "border-l-[#6654f1] bg-[linear-gradient(189deg,rgba(105,234,203,.15),rgba(234,204,248,.15)_45%,rgba(102,84,241,.15))] text-ink dark:border-l-[#ac32e4] dark:bg-[linear-gradient(161deg,rgba(62,123,250,.175)_20%,rgba(83,31,135,.35)_37%,rgba(102,0,204,0)_56%,rgba(62,123,250,.175)_77%)]",
                    focusRing,
                  )}
                >
                  {item.icon}
                  {item.label}
                  {count !== null ? (
                    <span className="ml-auto text-[10.569px] leading-[15.853px] text-ink-muted tabular-nums">
                      {count}
                      <span className="sr-only"> {count === 1 ? "application" : "applications"}</span>
                    </span>
                  ) : null}
                </button>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="mt-auto px-2.5">
        <Menu.Root>
          <Menu.Trigger className={cn("mb-2 flex min-h-9 w-full items-center gap-2 px-3.5 text-nav text-ink-nav", focusRing)}>
            <DesignIcon name="settings" />Settings
          </Menu.Trigger>
          <Menu.Portal>
            <Menu.Positioner side="top" align="start" sideOffset={6} className="z-50">
              <Menu.Popup className={menuPopup}>
                {onCsv && <>
                  <Menu.Item className={menuItem} onClick={() => onCsv("import")}>Import CSV</Menu.Item>
                  <Menu.Item className={menuItem} onClick={() => onCsv("export")}>Export CSV</Menu.Item>
                </>}
                <Menu.Item className={menuItem} onClick={onSignOut}>Sign out</Menu.Item>
              </Menu.Popup>
            </Menu.Positioner>
          </Menu.Portal>
        </Menu.Root>
      <div className="flex items-center gap-2.5 border-t border-line px-2 pt-3">
        <span aria-hidden className="grid size-8 shrink-0 place-items-center rounded-full bg-brand/80 text-caption font-semibold text-brand-ink">
          {user?.name
            .split(" ")
            .filter(Boolean)
            .map((part) => part[0])
            .join("")
            .slice(0, 2)
            .toUpperCase() ?? "··"}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-ui text-ink">{user?.name ?? "Signed in"}</span>
          <span className="block truncate text-caption text-ink-muted">{user?.email ?? ""}</span>
        </span>
        <button type="button" onClick={onSignOut} aria-label="Sign out" className={cn("grid size-8 place-items-center rounded-control text-ink-muted hover:bg-chip hover:text-ink", focusRing)}>
          <LogOut className="size-4" />
        </button>
      </div>
      </div>
    </div>
  );
}
