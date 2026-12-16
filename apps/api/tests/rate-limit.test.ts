import type { Request, Response } from "express";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { forwardedClientIp } from "../src/lib/forwardedClientIp.js";
import { createLimiter } from "../src/middleware/arcjet.middleware.js";

const SECRET = "test-web-proxy-secret-that-is-32-characters";

describe("forwardedClientIp", () => {
  const headers = {
    "x-offerline-client-ip": "203.0.113.7",
    "x-offerline-proxy-secret": SECRET,
  };

  it("returns the visitor IP when the web app proves its identity", () => {
    expect(forwardedClientIp(headers, SECRET)).toBe("203.0.113.7");
  });

  it.each([
    ["a wrong secret", { ...headers, "x-offerline-proxy-secret": "guess" }, SECRET],
    ["no secret header", { "x-offerline-client-ip": "203.0.113.7" }, SECRET],
    ["no configured secret", headers, undefined],
    ["a malformed IP", { ...headers, "x-offerline-client-ip": "not-an-ip" }, SECRET],
  ])("ignores the forwarded IP with %s", (_case, input, secret) => {
    expect(forwardedClientIp(input, secret)).toBeUndefined();
  });
});

describe("createLimiter", () => {
  const allowed = { isDenied: () => false, isErrored: () => false };
  const denied = { isDenied: () => true, isErrored: () => false };
  const errored = { isDenied: () => false, isErrored: () => true };

  beforeEach(() => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  async function run(protect: () => Promise<typeof allowed>, failClosed: boolean) {
    const next = vi.fn();
    const limiter = createLimiter({ protect, failClosed, deniedMessage: "Slow down." });
    await limiter({} as Request, {} as Response, next);
    expect(next).toHaveBeenCalledTimes(1);
    return next.mock.calls[0]?.[0] as unknown;
  }

  it("lets allowed requests through", async () => {
    expect(await run(async () => allowed, true)).toBeUndefined();
  });

  it("rejects denied requests with 429", async () => {
    expect(await run(async () => denied, false)).toMatchObject({
      statusCode: 429,
      code: "RATE_LIMITED",
    });
  });

  it.each([
    ["returns an error decision", async () => errored],
    ["throws", async () => Promise.reject(new Error("unreachable"))],
  ])("blocks authentication but not general traffic when the limiter %s", async (_case, protect) => {
    expect(await run(protect, true)).toMatchObject({
      statusCode: 503,
      code: "RATE_LIMIT_UNAVAILABLE",
    });
    expect(await run(protect, false)).toBeUndefined();
  });
});
