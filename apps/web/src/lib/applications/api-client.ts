import type {
  ActivityWithApplication,
  Application,
  ApplicationDetail,
  ApplicationDraft,
  ApplicationPatch,
  Stage,
} from "./types";

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
    public readonly fieldErrors: Record<string, string[]> = {},
  ) {
    super(message);
    this.name = "ApiError";
  }
}

type ErrorBody = {
  error?: {
    code?: string;
    message?: string;
    details?: { fieldErrors?: Record<string, string[]>; formErrors?: string[] };
  };
};

let unauthorizedHandler: (() => void) | null = null;

export function onUnauthorized(handler: (() => void) | null): void {
  unauthorizedHandler = handler;
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  let response: Response;
  try {
    response = await fetch(path, {
      ...init,
      headers: { Accept: "application/json", ...(init.body ? { "Content-Type": "application/json" } : {}) },
      cache: "no-store",
    });
  } catch {
    throw new ApiError(0, "NETWORK", "You appear to be offline. Check your connection and try again.");
  }

  if (response.status === 204) return undefined as T;
  const body = (await response.json().catch(() => null)) as ({ data?: T } & ErrorBody) | null;

  if (!response.ok) {
    if (response.status === 401) unauthorizedHandler?.();
    const details = body?.error?.details;
    const message =
      details?.formErrors?.[0] ??
      body?.error?.message ??
      "Something went wrong. Please try again.";
    throw new ApiError(response.status, body?.error?.code ?? "UNKNOWN", message, details?.fieldErrors ?? {});
  }
  return body?.data as T;
}

const json = (value: unknown) => JSON.stringify(value);

export type CsvPreview = {
  rows: { row: number; company: string; role: string; status: "new" | "duplicate" | "invalid"; errors: string[] }[];
  added: number; ready: number; duplicates: number; invalid: number;
};

export const applicationsApi = {
  importCsv: (csv: string, commit: boolean) => request<CsvPreview>("/api/applications/import", { method: "POST", body: json({ csv, commit }) }),
  exportCsv: () => request<{ csv: string }>("/api/applications/export"),
  list: () => request<Application[]>("/api/applications"),
  get: (id: number) => request<ApplicationDetail>(`/api/applications/${id}`),
  create: (draft: ApplicationDraft) =>
    request<ApplicationDetail>("/api/applications", { method: "POST", body: json(draft) }),
  update: (id: number, patch: ApplicationPatch) =>
    request<ApplicationDetail>(`/api/applications/${id}`, { method: "PATCH", body: json(patch) }),
  changeStage: (id: number, stage: Stage, reason?: string, expectedStage?: Stage) =>
    request<ApplicationDetail>(`/api/applications/${id}/stage`, {
      method: "POST",
      body: json({ stage, reason, expectedStage }),
    }),
  setNextStep: (id: number, title: string, dueDate: string | null) =>
    request<ApplicationDetail>(`/api/applications/${id}/next-step`, {
      method: "PUT",
      body: json({ title, dueDate }),
    }),
  completeNextStep: (id: number) =>
    request<ApplicationDetail>(`/api/applications/${id}/next-step/complete`, { method: "POST" }),
  remove: (id: number) => request<void>(`/api/applications/${id}`, { method: "DELETE" }),
  activity: (limit = 50) => request<ActivityWithApplication[]>(`/api/applications/activity?limit=${limit}`),
};

export type SessionUser = { id: number; name: string; email: string };

export const authApi = {
  signIn: (email: string, password: string) =>
    request<{ user: SessionUser }>("/api/auth/sign-in", { method: "POST", body: json({ email, password }) }),
  signUp: (name: string, email: string, password: string) =>
    request<{ user: SessionUser }>("/api/auth/sign-up", { method: "POST", body: json({ name, email, password }) }),
  signOut: () => request<void>("/api/auth/sign-out", { method: "POST" }),
  me: () => request<SessionUser>("/api/auth/me"),
};
