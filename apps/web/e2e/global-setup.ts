import { execFileSync } from "node:child_process";
import { resolve } from "node:path";

import { assertDisposableDatabaseName } from "../../api/tests/helpers/assert-disposable-database-name";

const repoRoot = resolve(__dirname, "../../..");

export default function globalSetup(): void {
  const url =
    process.env.E2E_DATABASE_URL ??
    "postgresql://offerline:offerline@127.0.0.1:5432/offerline_e2e?sslmode=disable";
  assertDisposableDatabaseName(
    url,
    "end-to-end tests need a database whose name ends in _e2e or _test.",
  );
  execFileSync("pnpm", ["--filter", "@offerline/api", "exec", "prisma", "migrate", "deploy"], {
    cwd: repoRoot,
    env: { ...process.env, NODE_ENV: "test", DATABASE_URL: url, DIRECT_URL: url },
    stdio: "inherit",
  });
}
