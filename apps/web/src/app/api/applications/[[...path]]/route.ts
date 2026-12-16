import { type NextRequest } from "next/server";

import {
  errorResponse,
  isSameOrigin,
  proxyAuthedRequest,
} from "@/lib/server/session";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ path?: string[] }> };

function isSafePathSegment(segment: string): boolean {
  if (segment.length === 0) return false;
  for (const character of segment) {
    const lower = character.toLowerCase();
    const isLetter = lower >= "a" && lower <= "z";
    const isDigit = character >= "0" && character <= "9";
    if (!isLetter && !isDigit && character !== "-") return false;
  }
  return true;
}

async function forward(request: NextRequest, { params }: Context) {
  const { path = [] } = await params;
  if (!path.every(isSafePathSegment)) {
    return errorResponse(404, "NOT_FOUND", "Route not found.");
  }

  const method = request.method;
  let body: string | undefined;
  if (method !== "GET" && method !== "DELETE") {
    if (!isSameOrigin(request)) {
      return errorResponse(403, "FORBIDDEN", "Cross-site requests are not allowed.");
    }
    const limit = path.length === 1 && path[0] === "import" ? 8 * 1024 * 1024 : 100 * 1024;
    const reader = request.body?.getReader();
    const chunks: Uint8Array[] = [];
    let size = 0;
    if (reader) {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        size += value.byteLength;
        if (size > limit) {
          await reader.cancel();
          return errorResponse(413, "PAYLOAD_TOO_LARGE", "Request body exceeds the allowed size limit.");
        }
        chunks.push(value);
      }
    }
    const bytes = new Uint8Array(size);
    let offset = 0;
    for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.byteLength; }
    const text = new TextDecoder().decode(bytes);
    body = text.length > 0 ? text : "{}";
  } else if (method === "DELETE" && !isSameOrigin(request)) {
    return errorResponse(403, "FORBIDDEN", "Cross-site requests are not allowed.");
  }

  const apiPath = ["/api/v1/applications", ...path].join("/");
  return proxyAuthedRequest(request, apiPath, {
    method,
    body,
    search: request.nextUrl.search,
  });
}

export const GET = forward;
export const POST = forward;
export const PUT = forward;
export const PATCH = forward;
export const DELETE = forward;
