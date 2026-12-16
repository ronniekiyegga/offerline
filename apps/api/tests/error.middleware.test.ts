import request from "supertest";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Prisma } from "../generated/prisma/client.js";
import { createApp } from "../src/app.js";
import { prisma } from "../src/database/neondb.js";

describe("error middleware sanitisation", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("does not expose Prisma meta for unique conflicts bubbling to the middleware", async () => {
    const err = new Prisma.PrismaClientKnownRequestError(
      "Unique constraint failed on the fields: (`email`)",
      {
        code: "P2002",
        clientVersion: "test",
        meta: {
          modelName: "User",
          target: ["email"],
          driverAdapterError: {
            connection:
              "postgresql://neondb_owner:super-secret@ep-example.neon.tech/neondb",
          },
        },
      },
    );

    vi.spyOn(prisma.user, "findUnique").mockRejectedValue(err);

    const res = await request(createApp())
      .post("/api/v1/auth/sign-in")
      .send({ email: "alice@example.com", password: "whatever" });

    expect(res.status).toBe(409);
    expect(res.body.error).toEqual({
      code: "CONFLICT",
      message: "A record with this unique value already exists.",
    });
    const body = JSON.stringify(res.body).toLowerCase();
    for (const leak of ["super-secret", "ep-example", "modelname", "driveradapter"]) {
      expect(body).not.toContain(leak);
    }
  });

  it("returns a stable 503 without schema or migration details when tables are missing", async () => {
    const err = new Prisma.PrismaClientKnownRequestError(
      'The table `public.User` does not exist in the current database.',
      {
        code: "P2021",
        clientVersion: "test",
        meta: {
          modelName: "User",
          table: "public.User",
        },
      },
    );

    vi.spyOn(prisma.user, "findUnique").mockRejectedValue(err);

    const res = await request(createApp())
      .post("/api/v1/auth/sign-in")
      .send({ email: "alice@example.com", password: "whatever" });

    expect(res.status).toBe(503);
    expect(res.body.error).toEqual({
      code: "SCHEMA_NOT_APPLIED",
      message: "The service is temporarily unavailable. Please try again later.",
    });
    const body = JSON.stringify(res.body).toLowerCase();
    for (const leak of ["migrate", "direct_url", "public.user", "modelname", "prisma"]) {
      expect(body).not.toContain(leak);
    }
  });

  it("never returns Prisma internals for unexpected Prisma errors", async () => {
    const err = new Prisma.PrismaClientKnownRequestError(
      "Timed out fetching a new connection from the connection pool.",
      {
        code: "P2024",
        clientVersion: "test",
        meta: {
          connection_limit: 1,
          timeout: 10,
        },
      },
    );

    vi.spyOn(prisma.user, "findUnique").mockRejectedValue(err);

    const res = await request(createApp())
      .post("/api/v1/auth/sign-in")
      .send({ email: "alice@example.com", password: "whatever" });

    expect(res.status).toBe(500);
    expect(res.body.error).toEqual({
      code: "INTERNAL_ERROR",
      message: "An unexpected error occurred",
    });
    expect(res.body.error.details).toBeUndefined();
    const body = JSON.stringify(res.body).toLowerCase();
    for (const leak of ["p2024", "connection_limit", "timeout"]) {
      expect(body).not.toContain(leak);
    }
  });
});
