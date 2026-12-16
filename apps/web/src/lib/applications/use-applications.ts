"use client";

import { useCallback, useEffect, useState } from "react";

import { ApiError, applicationsApi } from "./api-client";
import { runCancellable } from "./cancellable";
import type { Application, ApplicationDetail } from "./types";

type ListState =
  | { status: "loading"; items: Application[]; error: null }
  | { status: "ready"; items: Application[]; error: null }
  | { status: "error"; items: Application[]; error: string };

function toListItem({ history, ...item }: ApplicationDetail): Application {
  void history;
  return item;
}

function errorMessage(error: unknown, fallback: string): string {
  return error instanceof ApiError ? error.message : fallback;
}

export function useApplications() {
  const [state, setState] = useState<ListState>({ status: "loading", items: [], error: null });
  const [attempt, setAttempt] = useState(0);

  useEffect(
    () =>
      runCancellable((isCancelled) => {
        applicationsApi
          .list()
          .then((items) => {
            if (!isCancelled()) setState({ status: "ready", items, error: null });
          })
          .catch((error: unknown) => {
            if (isCancelled()) return;
            setState((previous) => ({
              status: "error",
              items: previous.items,
              error: errorMessage(error, "Your applications could not be loaded."),
            }));
          });
      }),
    [attempt],
  );

  const reload = useCallback(() => {
    setState((previous) => ({ status: "loading", items: previous.items, error: null }));
    setAttempt((count) => count + 1);
  }, []);

  const applyServerCopy = useCallback((detail: ApplicationDetail) => {
    setState((previous) => ({
      ...previous,
      items: [toListItem(detail), ...previous.items.filter((item) => item.id !== detail.id)],
    }));
  }, []);

  const removeLocally = useCallback((id: number) => {
    setState((previous) => ({ ...previous, items: previous.items.filter((item) => item.id !== id) }));
  }, []);

  return { ...state, reload, applyServerCopy, removeLocally };
}

type DetailSnapshot = {
  forId: number | null;
  detail: ApplicationDetail | null;
  error: string | null;
};

export type DetailStatus = "idle" | "loading" | "ready" | "error";

export function useApplicationDetail(id: number | null) {
  const [snapshot, setSnapshot] = useState<DetailSnapshot>({ forId: null, detail: null, error: null });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (id === null) return;
    return runCancellable((isCancelled) => {
      applicationsApi
        .get(id)
        .then((detail) => {
          if (!isCancelled()) setSnapshot({ forId: id, detail, error: null });
        })
        .catch((error: unknown) => {
          if (!isCancelled()) {
            setSnapshot({
              forId: id,
              detail: null,
              error: errorMessage(error, "This application could not be loaded."),
            });
          }
        });
    });
  }, [id, attempt]);

  const current = snapshot.forId === id ? snapshot : { forId: id, detail: null, error: null };
  const status: DetailStatus =
    id === null ? "idle" : current.error ? "error" : current.detail ? "ready" : "loading";

  const reload = useCallback(() => {
    setSnapshot({ forId: null, detail: null, error: null });
    setAttempt((count) => count + 1);
  }, []);

  const setDetail = useCallback((detail: ApplicationDetail) => {
    setSnapshot({ forId: detail.id, detail, error: null });
  }, []);

  return { status, detail: current.detail, error: current.error, reload, setDetail };
}
