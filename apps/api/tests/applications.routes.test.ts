import request from "supertest";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createApp } from "../src/app.js";
import { prisma } from "../src/database/neondb.js";
import { issueAccessToken } from "../src/lib/jwtAccess.js";
import { isBackwardMove } from "../src/models/application.models.js";

function bearer(userId: number): { Authorization: string } {
  return { Authorization: `Bearer ${issueAccessToken(userId)}` };
}

const createdAt = new Date("2026-11-01T09:30:00.000Z");

function applicationRow(overrides: Record<string, unknown> = {}) {
  return {
    id: 7,
    userId: 11,
    company: "Meridian Pay",
    role: "Software Engineer II",
    jobUrl: null,
    location: "London",
    workMode: "HYBRID" as const,
    stage: "APPLIED" as const,
    notes: null,
    stageChangedAt: createdAt,
    createdAt,
    updatedAt: createdAt,
    tasks: [],
    ...overrides,
  };
}

function runTransactionsInline() {
  vi.spyOn(prisma, "$transaction").mockImplementation(((fn: (tx: typeof prisma) => unknown) => fn(prisma)) as never);
  vi.spyOn(prisma, "$queryRaw").mockResolvedValue([] as never);
}

// Every application query runs inside an owner-scoped transaction.
beforeEach(() => {
  runTransactionsInline();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("applications API: authentication", () => {
  it.each([
    ["get", "/api/v1/applications"],
    ["post", "/api/v1/applications"],
    ["get", "/api/v1/applications/activity"],
    ["get", "/api/v1/applications/7"],
    ["patch", "/api/v1/applications/7"],
    ["delete", "/api/v1/applications/7"],
    ["post", "/api/v1/applications/7/stage"],
    ["put", "/api/v1/applications/7/next-step"],
    ["post", "/api/v1/applications/7/next-step/complete"],
  ] as const)("requires authentication for %s %s", async (method, path) => {
    const res = await request(createApp())[method](path);
    expect(res.status).toBe(401);
    expect(res.body.error?.code).toBe("UNAUTHORIZED");
  });
});

describe("applications API: owner scoping", () => {
  it("lists only the authenticated owner's applications and maps the open next step", async () => {
    const findMany = vi.spyOn(prisma.application, "findMany").mockResolvedValue([
      applicationRow({ tasks: [{ id: 3, title: "Follow up", dueDate: new Date("2026-11-14T00:00:00.000Z") }] }),
    ] as never);

    const res = await request(createApp()).get("/api/v1/applications?status=active").set(bearer(11));

    expect(res.status).toBe(200);
    expect(findMany.mock.calls[0]?.[0]?.where).toMatchObject({ userId: 11, stage: { in: ["SAVED", "APPLIED", "SCREENING", "INTERVIEWING", "OFFER"] } });
    expect(res.body.data[0]).toMatchObject({ id: 7, isClosed: false, nextStep: { id: 3, title: "Follow up", dueDate: "2026-11-14" } });
  });

  it("returns 404 for an application id the user does not own", async () => {
    const findFirst = vi.spyOn(prisma.application, "findFirst").mockResolvedValue(null);

    const res = await request(createApp()).get("/api/v1/applications/7").set(bearer(12));

    expect(res.status).toBe(404);
    expect(findFirst.mock.calls[0]?.[0]?.where).toEqual({ id: 7, userId: 12 });
  });

  it("deletes with the owner in the filter and reports 404 when nothing matched", async () => {
    const deleteMany = vi.spyOn(prisma.application, "deleteMany").mockResolvedValue({ count: 0 });

    const res = await request(createApp()).delete("/api/v1/applications/7").set(bearer(12));

    expect(res.status).toBe(404);
    expect(deleteMany.mock.calls[0]?.[0]?.where).toEqual({ id: 7, userId: 12 });
  });

  it("caps the activity feed and scopes it to the owner", async () => {
    const findMany = vi.spyOn(prisma.applicationActivity, "findMany").mockResolvedValue([]);

    const res = await request(createApp()).get("/api/v1/applications/activity?limit=500").set(bearer(11));

    expect(res.status).toBe(400);
    expect(findMany).not.toHaveBeenCalled();

    const ok = await request(createApp()).get("/api/v1/applications/activity?limit=20").set(bearer(11));
    expect(ok.status).toBe(200);
    expect(findMany.mock.calls[0]?.[0]).toMatchObject({ where: { userId: 11 }, take: 20 });
  });
});

describe("applications API: stage changes", () => {
  it("rejects a backward move without a reason before writing anything", async () => {
    runTransactionsInline();
    vi.spyOn(prisma.application, "findFirst").mockResolvedValue({ stage: "SCREENING" } as never);
    const updateMany = vi.spyOn(prisma.application, "updateMany");

    const res = await request(createApp())
      .post("/api/v1/applications/7/stage")
      .set(bearer(11))
      .send({ stage: "APPLIED" });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("REASON_REQUIRED");
    expect(updateMany).not.toHaveBeenCalled();
  });

  it("reports a conflict when the stage changed between the read and the write", async () => {
    runTransactionsInline();
    vi.spyOn(prisma.application, "findFirst").mockResolvedValue({ stage: "SAVED" } as never);
    const updateMany = vi.spyOn(prisma.application, "updateMany").mockResolvedValue({ count: 0 });
    const activity = vi.spyOn(prisma.applicationActivity, "create");

    const res = await request(createApp())
      .post("/api/v1/applications/7/stage")
      .set(bearer(11))
      .send({ stage: "APPLIED" });

    expect(res.status).toBe(409);
    expect(updateMany.mock.calls[0]?.[0]?.where).toEqual({ id: 7, userId: 11, stage: "SAVED" });
    expect(activity).not.toHaveBeenCalled();
  });

  it("rejects an unknown stage", async () => {
    const res = await request(createApp())
      .post("/api/v1/applications/7/stage")
      .set(bearer(11))
      .send({ stage: "HIRED" });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("VALIDATION_ERROR");
  });

  it.each([
    ["SAVED", "APPLIED", false],
    ["OFFER", "INTERVIEWING", true],
    ["SCREENING", "REJECTED", false],
    ["REJECTED", "SCREENING", true],
    ["ACCEPTED", "WITHDRAWN", false],
  ] as const)("treats %s → %s as backward: %s", (from, to, expected) => {
    expect(isBackwardMove(from, to)).toBe(expected);
  });
});

describe("applications API: validation", () => {
  it.each([
    ["an empty role", { company: "Acme", role: "  " }],
    ["a javascript: job link", { company: "Acme", role: "Engineer", jobUrl: "javascript:alert(1)" }],
    ["an unknown work mode", { company: "Acme", role: "Engineer", workMode: "SOMETIMES" }],
    ["a company over 120 characters", { company: "x".repeat(121), role: "Engineer" }],
  ])("rejects creating with %s", async (_label, body) => {
    const create = vi.spyOn(prisma, "$transaction");
    const res = await request(createApp()).post("/api/v1/applications").set(bearer(11)).send(body);
    expect(res.status).toBe(400);
    expect(create).not.toHaveBeenCalled();
  });

  it("rejects an empty update", async () => {
    const res = await request(createApp()).patch("/api/v1/applications/7").set(bearer(11)).send({});
    expect(res.status).toBe(400);
  });

  it("rejects a next step without a title", async () => {
    const res = await request(createApp())
      .put("/api/v1/applications/7/next-step")
      .set(bearer(11))
      .send({ dueDate: "2026-11-20" });
    expect(res.status).toBe(400);
  });

  it("rejects a non-numeric id", async () => {
    const res = await request(createApp()).get("/api/v1/applications/abc").set(bearer(11));
    expect(res.status).toBe(400);
  });
});
