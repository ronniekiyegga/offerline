import request from "supertest";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { app, auth, prisma, resetDatabase, signUp } from "./helpers.js";

const base = "/api/v1/applications";

async function createApplication(token: string, body: Record<string, unknown> = {}) {
  const res = await request(app)
    .post(base)
    .set(auth(token))
    .send({ company: "Northwind Labs", role: "Full-Stack Engineer", ...body });
  expect(res.status).toBe(201);
  return res.body.data as { id: number; stage: string; nextStep: { title: string; dueDate: string | null } | null };
}

beforeEach(async () => {
  await resetDatabase();
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe("application lifecycle against PostgreSQL", () => {
  it("creates an application with its first next step and history in one write", async () => {
    const { token } = await signUp();
    const created = await createApplication(token, {
      jobUrl: "https://example.com/jobs/42",
      workMode: "HYBRID",
      location: "London",
      nextStep: "Tailor CV",
      nextStepDueDate: "2026-11-20",
      notes: "Referred by Sam.",
    });

    expect(created.stage).toBe("SAVED");
    expect(created.nextStep).toMatchObject({ title: "Tailor CV", dueDate: "2026-11-20" });

    const res = await request(app).get(`${base}/${created.id}`).set(auth(token));
    expect(res.status).toBe(200);
    expect(res.body.data.history.map((h: { type: string }) => h.type).sort()).toEqual([
      "CREATED",
      "NEXT_STEP_SET",
    ]);
  });

  it("allows application tracking with no billing or subscription record", async () => {
    const { id: userId, token } = await signUp();
    expect(await prisma.subscription.count({ where: { userId } })).toBe(0);

    const created = await createApplication(token, { company: "Free Track Co", role: "Engineer" });
    const listed = await request(app).get(base).set(auth(token));

    expect(listed.status).toBe(200);
    expect(listed.body.data).toEqual(
      expect.arrayContaining([expect.objectContaining({ id: created.id, company: "Free Track Co" })]),
    );
    expect(await prisma.subscription.count({ where: { userId } })).toBe(0);
  });

  it("moves forward freely, needs a reason to move back, and records both", async () => {
    const { token } = await signUp();
    const { id } = await createApplication(token);

    const forward = await request(app).post(`${base}/${id}/stage`).set(auth(token)).send({ stage: "SCREENING" });
    expect(forward.status).toBe(200);
    expect(forward.body.data.stage).toBe("SCREENING");

    const noReason = await request(app).post(`${base}/${id}/stage`).set(auth(token)).send({ stage: "APPLIED" });
    expect(noReason.status).toBe(400);
    expect(noReason.body.error.code).toBe("REASON_REQUIRED");

    const back = await request(app)
      .post(`${base}/${id}/stage`)
      .set(auth(token))
      .send({ stage: "APPLIED", reason: "Take-home was cancelled." });
    expect(back.status).toBe(200);

    const rows = await prisma.applicationActivity.findMany({
      where: { applicationId: id, type: "STAGE_CHANGED" },
      orderBy: { id: "asc" },
    });
    expect(rows.map((r) => [r.fromStage, r.toStage, r.reason])).toEqual([
      ["SAVED", "SCREENING", null],
      ["SCREENING", "APPLIED", "Take-home was cancelled."],
    ]);
    const stored = await prisma.application.findUniqueOrThrow({ where: { id } });
    expect(stored.stage).toBe("APPLIED");
  });

  it("closes an application without a reason and needs one to reopen it", async () => {
    const { token } = await signUp();
    const { id } = await createApplication(token, { stage: "INTERVIEWING" });

    const closed = await request(app).post(`${base}/${id}/stage`).set(auth(token)).send({ stage: "REJECTED" });
    expect(closed.status).toBe(200);
    expect(closed.body.data.isClosed).toBe(true);

    const list = await request(app).get(`${base}?status=closed`).set(auth(token));
    expect(list.body.data.map((a: { id: number }) => a.id)).toEqual([id]);

    const reopen = await request(app).post(`${base}/${id}/stage`).set(auth(token)).send({ stage: "INTERVIEWING" });
    expect(reopen.body.error.code).toBe("REASON_REQUIRED");
  });

  it("keeps exactly one open next step, completes it and records each change", async () => {
    const { token } = await signUp();
    const { id } = await createApplication(token, { nextStep: "Follow up" });

    const replaced = await request(app)
      .put(`${base}/${id}/next-step`)
      .set(auth(token))
      .send({ title: "Prepare system design notes", dueDate: "2026-11-12" });
    expect(replaced.status).toBe(200);
    expect(replaced.body.data.nextStep).toMatchObject({ title: "Prepare system design notes", dueDate: "2026-11-12" });
    expect(await prisma.applicationTask.count({ where: { applicationId: id, completedAt: null } })).toBe(1);

    const done = await request(app).post(`${base}/${id}/next-step/complete`).set(auth(token));
    expect(done.status).toBe(200);
    expect(done.body.data.nextStep).toBeNull();

    const again = await request(app).post(`${base}/${id}/next-step/complete`).set(auth(token));
    expect(again.status).toBe(404);

    const types = (await prisma.applicationActivity.findMany({ where: { applicationId: id }, orderBy: { id: "asc" } })).map((a) => a.type);
    expect(types).toEqual(["CREATED", "NEXT_STEP_SET", "NEXT_STEP_SET", "NEXT_STEP_COMPLETED"]);
  });

  it("updates notes and details, recording history only for real changes", async () => {
    const { token } = await signUp();
    const { id } = await createApplication(token);

    const res = await request(app).patch(`${base}/${id}`).set(auth(token)).send({ notes: "Ask about on-call.", location: "Leeds" });
    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({ notes: "Ask about on-call.", location: "Leeds" });

    const unchanged = await request(app).patch(`${base}/${id}`).set(auth(token)).send({ location: "Leeds" });
    expect(unchanged.status).toBe(200);

    const types = (await prisma.applicationActivity.findMany({ where: { applicationId: id } })).map((a) => a.type).sort();
    expect(types).toEqual(["CREATED", "DETAILS_UPDATED", "NOTES_UPDATED"]);
  });

  it("deletes an application with its tasks and history", async () => {
    const { token } = await signUp();
    const { id } = await createApplication(token, { nextStep: "Apply" });

    const res = await request(app).delete(`${base}/${id}`).set(auth(token));
    expect(res.status).toBe(204);
    expect(await prisma.application.count()).toBe(0);
    expect(await prisma.applicationTask.count()).toBe(0);
    expect(await prisma.applicationActivity.count()).toBe(0);
  });
});

describe("ownership is enforced by the API and the database queries", () => {
  it("returns 404 for every read and write on another candidate's application and changes nothing", async () => {
    const owner = await signUp("Owner");
    const other = await signUp("Other");
    const { id } = await createApplication(owner.token, { nextStep: "Follow up", notes: "Private" });
    const before = await prisma.application.findUniqueOrThrow({ where: { id } });

    const attempts = [
      request(app).get(`${base}/${id}`).set(auth(other.token)),
      request(app).patch(`${base}/${id}`).set(auth(other.token)).send({ notes: "hijacked" }),
      request(app).post(`${base}/${id}/stage`).set(auth(other.token)).send({ stage: "OFFER" }),
      request(app).put(`${base}/${id}/next-step`).set(auth(other.token)).send({ title: "hijacked" }),
      request(app).post(`${base}/${id}/next-step/complete`).set(auth(other.token)),
      request(app).delete(`${base}/${id}`).set(auth(other.token)),
    ];
    for (const res of await Promise.all(attempts)) {
      expect(res.status).toBe(404);
      expect(res.body.error.code).toBe("NOT_FOUND");
    }

    const after = await prisma.application.findUniqueOrThrow({ where: { id } });
    expect(after).toEqual(before);
    expect(await prisma.applicationTask.count({ where: { applicationId: id, completedAt: null } })).toBe(1);
    expect(await prisma.applicationActivity.count({ where: { userId: other.id } })).toBe(0);
  });

  it("never lists another candidate's applications or history", async () => {
    const owner = await signUp("Owner");
    const other = await signUp("Other");
    await createApplication(owner.token);

    const list = await request(app).get(base).set(auth(other.token));
    expect(list.status).toBe(200);
    expect(list.body.data).toEqual([]);

    const activity = await request(app).get(`${base}/activity`).set(auth(other.token));
    expect(activity.body.data).toEqual([]);
  });

  it("rejects requests without a valid token", async () => {
    const list = await request(app).get(base);
    expect(list.status).toBe(401);

    const forged = await request(app).get(base).set({ Authorization: "Bearer not-a-token" });
    expect(forged.status).toBe(401);
  });
});

describe("transitions are atomic under concurrency", () => {
  it("lets only one of two simultaneous stage changes win", async () => {
    const { token } = await signUp();
    const { id } = await createApplication(token);

    const results = await Promise.all([
      request(app).post(`${base}/${id}/stage`).set(auth(token)).send({ stage: "APPLIED" }),
      request(app).post(`${base}/${id}/stage`).set(auth(token)).send({ stage: "SCREENING" }),
    ]);
    const statuses = results.map((r) => r.status).sort();
    expect(statuses).toEqual([200, 409]);

    const stored = await prisma.application.findUniqueOrThrow({ where: { id } });
    const changes = await prisma.applicationActivity.findMany({ where: { applicationId: id, type: "STAGE_CHANGED" } });
    expect(changes).toHaveLength(1);
    expect(changes[0]?.toStage).toBe(stored.stage);
  });

  it("never leaves two open next steps after simultaneous updates", async () => {
    const { token } = await signUp();
    const { id } = await createApplication(token);

    const results = await Promise.all(
      ["Call recruiter", "Send portfolio", "Book interview"].map((title) =>
        request(app).put(`${base}/${id}/next-step`).set(auth(token)).send({ title }),
      ),
    );
    expect(results.every((r) => r.status === 200)).toBe(true);
    expect(await prisma.applicationTask.count({ where: { applicationId: id, completedAt: null } })).toBe(1);
  });

  it("rolls back the stage change when its history entry cannot be written", async () => {
    const { token } = await signUp();
    const { id } = await createApplication(token);

    await prisma.$executeRawUnsafe(
      'ALTER TABLE "ApplicationActivity" ADD CONSTRAINT "test_reject_offer" CHECK ("toStage" IS DISTINCT FROM \'OFFER\')',
    );
    try {
      const res = await request(app).post(`${base}/${id}/stage`).set(auth(token)).send({ stage: "OFFER" });
      expect(res.status).toBe(500);
      const stored = await prisma.application.findUniqueOrThrow({ where: { id } });
      expect(stored.stage).toBe("SAVED");
    } finally {
      await prisma.$executeRawUnsafe('ALTER TABLE "ApplicationActivity" DROP CONSTRAINT "test_reject_offer"');
    }
  });
});

describe("request validation", () => {
  it.each([
    ["missing company", { role: "Engineer" }],
    ["a job link that is not a URL", { company: "Acme", role: "Engineer", jobUrl: "acme jobs" }],
    ["an impossible due date", { company: "Acme", role: "Engineer", nextStep: "Apply", nextStepDueDate: "2026-02-30" }],
    ["a due date without a next step", { company: "Acme", role: "Engineer", nextStepDueDate: "2026-11-20" }],
    ["a closed stage on create", { company: "Acme", role: "Engineer", stage: "REJECTED" }],
    ["an unknown field", { company: "Acme", role: "Engineer", userId: 1 }],
  ])("rejects %s", async (_label, body) => {
    const { token } = await signUp();
    const res = await request(app).post(base).set(auth(token)).send(body);
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("VALIDATION_ERROR");
    expect(await prisma.application.count()).toBe(0);
  });
});
