import { afterEach, describe, expect, it, vi } from "vitest";

const { load } = vi.hoisted(() => ({ load: vi.fn() }));
vi.mock("dotenv", () => ({ config: load }));
vi.mock("node:fs", () => ({ existsSync: (path: string) => path.endsWith("/apps/api/package.json") || path.endsWith("/.env") || path.includes("/.env.") }));

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
  load.mockReset();
});

describe("Neon environment loading", () => {
  it("never loads root production credentials in test mode", async () => {
    vi.stubEnv("NODE_ENV", "test");
    await import("../src/config/env.js");
    expect(load).toHaveBeenCalledTimes(2);
    expect(load.mock.calls.every(([options]) => options.path.includes("/apps/api/"))).toBe(true);
  });

  it("fills missing development values from Neon root env files without overriding package values", async () => {
    vi.stubEnv("NODE_ENV", "development");
    await import("../src/config/env.js");
    expect(load).toHaveBeenCalledTimes(4);
    expect(load.mock.calls[2]![0].path.endsWith("/.env.local")).toBe(true);
    expect(load.mock.calls[3]![0].path.endsWith("/.env")).toBe(true);
    expect(load.mock.calls.slice(2).every(([options]) => !options.override)).toBe(true);
  });

  it("prefers the CLI unpooled migration URL over the legacy direct URL", async () => {
    vi.stubEnv("NODE_ENV", "test");
    vi.stubEnv("DATABASE_URL_UNPOOLED", "postgresql://localhost/neon_test");
    vi.stubEnv("DIRECT_URL", "postgresql://localhost/legacy_test");
    const { env } = await import("../src/config/env.js");
    expect(env.DIRECT_URL).toBe("postgresql://localhost/neon_test");
  });

  it("does not mix a package or host database with production root migration credentials", async () => {
    vi.stubEnv("NODE_ENV", "development");
    vi.stubEnv("DATABASE_URL", "postgresql://localhost/local_test");
    vi.stubEnv("DIRECT_URL", undefined);
    vi.stubEnv("DATABASE_URL_UNPOOLED", undefined);
    load.mockImplementation((options) => {
      if (options.processEnv) options.processEnv.DATABASE_URL_UNPOOLED = "postgresql://production/remote";
    });
    const { env } = await import("../src/config/env.js");
    expect(env.DATABASE_URL).toBe("postgresql://localhost/local_test");
    expect(env.DIRECT_URL).toBeUndefined();
  });

});
