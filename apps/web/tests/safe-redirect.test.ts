import { describe, expect, it } from "vitest";

import { safeRedirectPath } from "../src/lib/safe-redirect";

describe("safeRedirectPath", () => {
  it.each(["/app", "/app?view=closed", "/app?app=12#notes"])("keeps the local path %s", (path) => {
    expect(safeRedirectPath(path)).toBe(path);
  });

  it.each([
    null,
    "",
    "https://evil.example",
    "javascript:alert(1)",
    "//evil.example",
    "/\\evil.example",
    "/\t/evil.example",
    "/..//evil.example",
  ])("falls back to the workspace for %j", (path) => {
    expect(safeRedirectPath(path)).toBe("/app");
  });
});
