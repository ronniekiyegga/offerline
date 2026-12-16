import type { NextRequest } from "next/server";

import { proxyAuthedRequest } from "@/lib/server/session";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  return proxyAuthedRequest(request, "/api/v1/users/me");
}
