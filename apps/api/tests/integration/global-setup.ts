import { execFileSync } from "node:child_process";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { assertDisposableDatabaseName } from "../helpers/assert-disposable-database-name.js";

const apiRoot = resolve(dirname(fileURLToPath(import.meta.url)), "../..");

export default function setup(): void {
  const url =
    process.env.TEST_DATABASE_URL ??
    "postgresql://offerline:offerline@127.0.0.1:5432/offerline_test?sslmode=disable";
  assertDisposableDatabaseName(
    url,
    "integration tests empty their tables, so the database name must end in _test or _e2e.",
  );
  execFileSync("pnpm", ["exec", "prisma", "migrate", "deploy"], {
    cwd: apiRoot,
    env: { ...process.env, NODE_ENV: "test", DATABASE_URL: url, DIRECT_URL: url },
    stdio: "inherit",
  });
}
