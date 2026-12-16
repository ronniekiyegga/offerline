import { NextResponse, type NextRequest } from "next/server";

import { clearSessionCookie, errorResponse, isSameOrigin, noStore } from "@/lib/server/session";

export const dynamic = "force-dynamic";

export function POST(request: NextRequest) {
  if (!isSameOrigin(request)) {
    return errorResponse(403, "FORBIDDEN", "Cross-site requests are not allowed.");
  }
  const response = new NextResponse(null, { status: 204, headers: noStore });
  clearSessionCookie(response);
  return response;
}
