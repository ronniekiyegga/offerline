import "server-only";

import { NextResponse, type NextRequest } from "next/server";

import { configuredApiBaseUrl, configuredProxySecret } from "./api-base-url";
import { clientIpHeaders } from "./client-ip-headers";

export const SESSION_COOKIE = "offerline_session";

const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7;
const UPSTREAM_TIMEOUT_MS = 10_000;

export const noStore = { "Cache-Control": "no-store, max-age=0" } as const;

export function setSessionCookie(response: NextResponse, token: string): void {
  response.cookies.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_MAX_AGE_SECONDS,
  });
}

export function clearSessionCookie(response: NextResponse): void {
  response.cookies.set(SESSION_COOKIE, "", { httpOnly: true, path: "/", maxAge: 0 });
}

export function errorResponse(status: number, code: string, message: string): NextResponse {
  return NextResponse.json({ error: { code, message } }, { status, headers: noStore });
}

export function isSameOrigin(request: NextRequest): boolean {
  const origin = request.headers.get("origin");
  if (origin === null) return true;
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  try {
    return host !== null && new URL(origin).host === host;
  } catch {
    return false;
  }
}

type UpstreamInit = {
  method: string;
  token?: string;
  body?: string;
  search?: string;
};

export async function callApi(
  request: NextRequest,
  path: string,
  { method, token, body, search = "" }: UpstreamInit,
): Promise<{ status: number; payload: unknown }> {
  const url = new URL(`${path}${search}`, configuredApiBaseUrl());
  const headers: Record<string, string> = {
    Accept: "application/json",
    ...clientIpHeaders(request.headers, configuredProxySecret()),
  };
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (token) headers.Authorization = `Bearer ${token}`;

  const response = await fetch(url, {
    method,
    headers,
    body,
    cache: "no-store",
    signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
  });
  if (response.status === 204) return { status: 204, payload: null };

  const text = await response.text();
  try {
    return { status: response.status, payload: text ? JSON.parse(text) : null };
  } catch {
    return {
      status: 502,
      payload: { error: { code: "BAD_GATEWAY", message: "The API returned an unreadable response." } },
    };
  }
}

export async function proxyAuthedRequest(
  request: NextRequest,
  apiPath: string,
  init: { method: string; body?: string; search?: string } = { method: "GET" },
): Promise<NextResponse> {
  const token = request.cookies.get(SESSION_COOKIE)?.value;
  if (!token) return errorResponse(401, "UNAUTHORIZED", "You are not signed in.");

  let upstream: { status: number; payload: unknown };
  try {
    upstream = await callApi(request, apiPath, { ...init, token });
  } catch (error) {
    return upstreamUnavailable(error);
  }

  const response =
    upstream.status === 204
      ? new NextResponse(null, { status: 204, headers: noStore })
      : NextResponse.json(upstream.payload, {
          status: upstream.status,
          headers: noStore,
        });
  if (upstream.status === 401) clearSessionCookie(response);
  return response;
}

export function upstreamUnavailable(error: unknown): NextResponse {
  console.error("API request failed:", error instanceof Error ? error.message : "unknown error");
  return errorResponse(503, "API_UNAVAILABLE", "Offerline can't reach its server right now. Try again in a moment.");
}
