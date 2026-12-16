import "server-only";

import { NextResponse, type NextRequest } from "next/server";

import {
  callApi,
  errorResponse,
  isSameOrigin,
  noStore,
  setSessionCookie,
  upstreamUnavailable,
} from "./session";

type AuthPayload = { data?: { user?: unknown; token?: unknown } };

export async function forwardAuth(request: NextRequest, apiPath: string): Promise<NextResponse> {
  if (!isSameOrigin(request)) {
    return errorResponse(403, "FORBIDDEN", "Cross-site requests are not allowed.");
  }
  let body: string;
  try {
    body = JSON.stringify(await request.json());
  } catch {
    return errorResponse(400, "INVALID_JSON", "Request body contains invalid JSON.");
  }

  let upstream: { status: number; payload: unknown };
  try {
    upstream = await callApi(request, apiPath, { method: "POST", body });
  } catch (error) {
    return upstreamUnavailable(error);
  }

  const payload = upstream.payload as AuthPayload | null;
  const token = payload?.data?.token;
  if (upstream.status >= 400 || typeof token !== "string") {
    return NextResponse.json(upstream.payload, { status: upstream.status, headers: noStore });
  }

  const response = NextResponse.json({ data: { user: payload?.data?.user } }, { status: upstream.status, headers: noStore });
  setSessionCookie(response, token);
  return response;
}
