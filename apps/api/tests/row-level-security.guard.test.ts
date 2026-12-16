import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

function sourceFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    return entry.isDirectory() ? sourceFiles(path) : path.endsWith(".ts") ? [path] : [];
  });
}

describe("row-level security guard", () => {
  const files = sourceFiles(join(import.meta.dirname, "../src"));

  it("never lets API code opt out of the application policies", () => {
    const offenders = files.filter((file) => readFileSync(file, "utf8").includes("bypass_rls"));
    expect(offenders).toEqual([]);
  });

  it("only touches application tables through the owner-scoped helper", () => {
    const direct = /\bprisma\.(application|applicationTask|applicationActivity)\b/;
    const offenders = files.filter((file) => direct.test(readFileSync(file, "utf8")));
    expect(offenders).toEqual([]);
  });
});
