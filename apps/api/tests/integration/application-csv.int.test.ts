import { afterAll, beforeEach, describe, expect, it } from "vitest";
import request from "supertest";
import { app, auth, prisma, resetDatabase, signUp } from "./helpers.js";

beforeEach(resetDatabase);
afterAll(() => prisma.$disconnect());
const url = "/api/v1/applications";

describe("CSV transfer", () => {
  it("previews without writing, atomically imports and safely retries concurrent requests", async () => {
    const user = await signUp();
    const csv = 'company,role,stage,nextStep,nextStepDueDate,notes\nAcme,Engineer,APPLIED,Follow up,2026-12-10,"hello, world"\nBeta,Designer,REJECTED,,,\nAcme,Engineer,APPLIED,,,';
    const preview = await request(app).post(`${url}/import`).set(auth(user.token)).send({ csv });
    expect(preview.status).toBe(200);
    expect(preview.body.data).toMatchObject({ ready: 2, duplicates: 1, invalid: 0, added: 0 });
    expect(await prisma.application.count()).toBe(0);
    const results = await Promise.all([1, 2].map(() => request(app).post(`${url}/import`).set(auth(user.token)).send({ csv, commit: true })));
    expect(results.map((result) => result.status)).toEqual([200, 200]);
    expect(results.reduce((sum, result) => sum + result.body.data.added, 0)).toBe(2);
    expect(await prisma.application.count()).toBe(2);
    expect(await prisma.applicationTask.count()).toBe(1);
    expect(await prisma.applicationActivity.count()).toBe(3);
    const exported = await request(app).get(`${url}/export`).set(auth(user.token));
    expect(exported.body.data.csv).toContain('"hello, world"');
    const again = await request(app).post(`${url}/import`).set(auth(user.token)).send({ csv: exported.body.data.csv, commit: true });
    expect(again.body.data).toMatchObject({ added: 0, duplicates: 2 });
  });
  it("rejects mixed invalid batches without partial writes and isolates owners", async () => {
    const owner = await signUp();
    const other = await signUp();
    const invalid = await request(app).post(`${url}/import`).set(auth(owner.token)).send({ csv: "company,role\nValid,Engineer\nInvalid,", commit: true });
    expect(invalid.status).toBe(400);
    expect(await prisma.application.count()).toBe(0);
    const csv = "company,role\nPrivate,Engineer";
    await request(app).post(`${url}/import`).set(auth(owner.token)).send({ csv, commit: true }).expect(200);
    const exported = await request(app).get(`${url}/export`).set(auth(other.token));
    expect(exported.body.data.csv).not.toContain("Private");
    const imported = await request(app).post(`${url}/import`).set(auth(other.token)).send({ csv, commit: true });
    expect(imported.body.data.added).toBe(1);
    await request(app).get(`${url}/export`).expect(401);
    await request(app).post(`${url}/import`).send({ csv }).expect(401);
  });
  it("rolls back the entire batch when a history write fails", async () => {
    const user = await signUp();
    await prisma.$executeRawUnsafe(`ALTER TABLE "ApplicationActivity" ADD CONSTRAINT "test_csv_history" CHECK ("detail" IS DISTINCT FROM 'Rejected · Engineer')`);
    try {
      const response = await request(app).post(`${url}/import`).set(auth(user.token)).send({
        csv: "company,role,nextStep\nValid,Engineer,Follow up\nRejected,Engineer,Follow up", commit: true,
      });
      expect(response.status).toBe(500);
      expect(await prisma.application.count()).toBe(0);
      expect(await prisma.applicationTask.count()).toBe(0);
      expect(await prisma.applicationActivity.count()).toBe(0);
    } finally {
      await prisma.$executeRawUnsafe('ALTER TABLE "ApplicationActivity" DROP CONSTRAINT "test_csv_history"');
    }
  });
  it("accepts the supported 500-row batch and rejects oversized source files", async () => {
    const user = await signUp();
    const csv = "company,role\n" + Array.from({ length: 500 }, (_, i) => `Company ${i},Engineer`).join("\n");
    const result = await request(app).post(`${url}/import`).set(auth(user.token)).send({ csv, commit: true });
    expect(result.status).toBe(200);
    expect(result.body.data.added).toBe(500);
    const oversized = await request(app).post(`${url}/import`).set(auth(user.token)).send({ csv: "x".repeat(1024 * 1024 + 1), commit: true });
    expect(oversized.status).toBe(400);
    expect(await prisma.application.count()).toBe(500);
  });
  it("rejects stale stage changes without creating misleading history", async () => {
    const user = await signUp();
    const created = await request(app).post(url).set(auth(user.token)).send({ company: "Acme", role: "Engineer" });
    const path = `${url}/${created.body.data.id}/stage`;
    await request(app).post(path).set(auth(user.token)).send({ stage: "APPLIED", expectedStage: "SAVED" }).expect(200);
    await request(app).post(path).set(auth(user.token)).send({ stage: "SCREENING", expectedStage: "SAVED" }).expect(409);
    expect(await prisma.applicationActivity.count({ where: { type: "STAGE_CHANGED" } })).toBe(1);
  });
});
