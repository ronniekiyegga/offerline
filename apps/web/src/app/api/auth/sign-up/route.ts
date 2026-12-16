import type { NextRequest } from "next/server";

import { forwardAuth } from "@/lib/server/auth-handler";

export const dynamic = "force-dynamic";

export function POST(request: NextRequest) {
  return forwardAuth(request, "/api/v1/auth/sign-up");
}
