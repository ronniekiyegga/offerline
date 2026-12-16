import { existsSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { config } from "dotenv";

import { isValidJwtExpiresIn } from "../lib/jwtExpiry.js";

function findPackageRoot(start: string): string {
  let current = start;
  while (true) {
    if (existsSync(resolve(current, "package.json"))) return current;
    const parent = dirname(current);
    if (parent === current) {
      throw new Error("Unable to locate the API package root.");
    }
    current = parent;
  }
}

const root = findPackageRoot(import.meta.dirname);
const base = resolve(root, ".env");

if (existsSync(base)) config({ path: base });

const raw = process.env.NODE_ENV?.trim().toLowerCase();
if (raw && raw !== "development" && raw !== "production" && raw !== "test") {
  throw new Error("NODE_ENV must be development, production, or test.");
}
const NODE_ENV = raw ?? "development";

config({ path: resolve(root, `.env.${NODE_ENV}.local`), override: true });

if (NODE_ENV !== "test") {
  const workspaceRoot = resolve(root, "../..");
  const databaseKeys = ["DATABASE_URL", "DATABASE_URL_UNPOOLED", "DIRECT_URL"];
  const hasDatabaseConfig = databaseKeys.some((key) => process.env[key] !== undefined);
  const fallback: Record<string, string> = {};
  for (const filename of [".env.local", ".env"]) {
    const path = resolve(workspaceRoot, filename);
    if (existsSync(path)) config({ path, processEnv: fallback });
  }
  for (const [key, value] of Object.entries(fallback)) {
    if (hasDatabaseConfig && databaseKeys.includes(key)) continue;
    if (process.env[key] === undefined) process.env[key] = value;
  }
}

process.env.NODE_ENV = NODE_ENV;

const DATABASE_URL = process.env.DATABASE_URL;
const DIRECT_URL = process.env.DATABASE_URL_UNPOOLED ?? process.env.DIRECT_URL;
const JWT_SECRET = process.env.JWT_SECRET;
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN;
const ARCJET_KEY_RAW = process.env.ARCJET_KEY?.trim();
const ARCJET_KEY =
  ARCJET_KEY_RAW && ARCJET_KEY_RAW.length > 0 ? ARCJET_KEY_RAW : undefined;
const WEB_PROXY_SECRET = process.env.WEB_PROXY_SECRET?.trim();
const PORT_RAW = Number(process.env.PORT ?? 5500);

if (!Number.isInteger(PORT_RAW) || PORT_RAW < 1 || PORT_RAW > 65_535) {
  throw new Error("PORT must be an integer between 1 and 65535.");
}

export const env = {
  NODE_ENV,
  PORT: PORT_RAW,
  DATABASE_URL,
  DIRECT_URL,
  JWT_SECRET,
  JWT_EXPIRES_IN,
  ARCJET_KEY,
  WEB_PROXY_SECRET,
} as const;

export function assertRuntimeConfig(): void {
  if (!DATABASE_URL) {
    throw new Error("DATABASE_URL is required.");
  }
  if (!JWT_SECRET || JWT_SECRET.length < 32) {
    throw new Error("JWT_SECRET must contain at least 32 characters.");
  }
  if (JWT_EXPIRES_IN && !isValidJwtExpiresIn(JWT_EXPIRES_IN)) {
    throw new Error(
      "JWT_EXPIRES_IN must be seconds or a duration such as 1h or 7d.",
    );
  }
  if (NODE_ENV === "production" && !ARCJET_KEY) {
    throw new Error("ARCJET_KEY is required in production.");
  }
  if (NODE_ENV === "production" && (!WEB_PROXY_SECRET || WEB_PROXY_SECRET.length < 32)) {
    throw new Error("WEB_PROXY_SECRET must contain at least 32 characters in production.");
  }
}
