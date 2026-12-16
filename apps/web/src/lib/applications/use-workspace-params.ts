"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useMemo } from "react";

import type { FlagKey, SortKey } from "./filters";
import { ALL_STAGES, type Stage } from "./types";

export type WorkspaceView = "pipeline" | "today" | "closed" | "history";
export type WorkspaceLayout = "board" | "list";

const VIEWS: WorkspaceView[] = ["pipeline", "today", "closed", "history"];
const SORTS: SortKey[] = ["due", "updated", "company", "added"];
const FLAGS: FlagKey[] = ["overdue", "needs-step"];

export type WorkspaceParams = {
  view: WorkspaceView;
  layout: WorkspaceLayout;
  query: string;
  stages: Stage[];
  flags: FlagKey[];
  sort: SortKey;
  selectedId: number | null;
};

function pick<T extends string>(value: string | null, allowed: readonly T[], fallback: T): T {
  return value !== null && (allowed as readonly string[]).includes(value) ? (value as T) : fallback;
}

function list<T extends string>(value: string | null, allowed: readonly T[]): T[] {
  if (!value) return [];
  return value.split(",").filter((v): v is T => (allowed as readonly string[]).includes(v));
}

export function useWorkspaceParams() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  const params = useMemo<WorkspaceParams>(() => {
    const id = Number(searchParams.get("app"));
    return {
      view: pick(searchParams.get("view"), VIEWS, "pipeline"),
      layout: pick(searchParams.get("layout"), ["board", "list"] as const, "board"),
      query: searchParams.get("q") ?? "",
      stages: list(searchParams.get("stage"), ALL_STAGES),
      flags: list(searchParams.get("flag"), FLAGS),
      sort: pick(searchParams.get("sort"), SORTS, "due"),
      selectedId: Number.isInteger(id) && id > 0 ? id : null,
    };
  }, [searchParams]);

  const update = useCallback(
    (patch: Partial<WorkspaceParams>) => {
      const next = { ...params, ...patch };
      const qs = new URLSearchParams();
      if (next.view !== "pipeline") qs.set("view", next.view);
      if (next.layout !== "board") qs.set("layout", next.layout);
      if (next.query) qs.set("q", next.query);
      if (next.stages.length) qs.set("stage", next.stages.join(","));
      if (next.flags.length) qs.set("flag", next.flags.join(","));
      if (next.sort !== "due") qs.set("sort", next.sort);
      if (next.selectedId !== null) qs.set("app", String(next.selectedId));
      const search = qs.toString();
      router.replace(search ? `${pathname}?${search}` : pathname, { scroll: false });
    },
    [params, pathname, router],
  );

  return { params, update };
}
