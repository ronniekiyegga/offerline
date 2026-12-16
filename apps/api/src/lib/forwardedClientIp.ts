import { createHash, timingSafeEqual } from "node:crypto";
import type { IncomingHttpHeaders } from "node:http";
import { isIP } from "node:net";

const CLIENT_IP_HEADER = "x-offerline-client-ip";
const PROXY_SECRET_HEADER = "x-offerline-proxy-secret";

function digest(value: string): Buffer {
  return createHash("sha256").update(value).digest();
}

export function forwardedClientIp(
  headers: IncomingHttpHeaders,
  expectedSecret: string | undefined,
): string | undefined {
  const secret = headers[PROXY_SECRET_HEADER];
  const clientIp = headers[CLIENT_IP_HEADER];
  if (!expectedSecret || typeof secret !== "string" || typeof clientIp !== "string") {
    return undefined;
  }
  if (!timingSafeEqual(digest(secret), digest(expectedSecret))) return undefined;
  return isIP(clientIp) === 0 ? undefined : clientIp;
}
