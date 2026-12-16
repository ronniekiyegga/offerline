import request from "supertest";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { prisma as appPrisma } from "../../src/database/neondb.js";
import { withOwner } from "../../src/database/ownerScope.js";
import { app, auth, prisma, resetDatabase, signUp } from "./helpers.js";

// These tests bypass the service layer and query the tables with the API's own
// database client, to prove PostgreSQL itself refuses cross-candidate access.

async function seedTwoCandidates() {
  const alice = await signUp("Alice");
  const bob = await signUp("Bob");
  for (const [who, company] of [[alice, "Alice Co"], [bob, "Bob Co"]] as const) {
    const res = await request(app)
      .post("/api/v1/applications")
      .set(auth(who.token))
      .send({ company, role: "Engineer", nextStep: "Follow up" });
    expect(res.status).toBe(201);
  }
  const bobApp = await prisma.application.findFirstOrThrow({ where: { userId: bob.id } });
  return { alice, bob, bobApp };
}

beforeEach(async () => {
  await resetDatabase();
});

afterAll(async () => {
  await prisma.$disconnect();
  await appPrisma.$disconnect();
});

describe("row-level security on application tables", () => {
  it("runs the API as a role that row-level security applies to", async () => {
    const [role] = await appPrisma.$queryRaw<{ rolsuper: boolean; rolbypassrls: boolean }[]>`
      SELECT rolsuper, rolbypassrls FROM pg_roles WHERE rolname = current_user`;
    expect(role).toEqual({ rolsuper: false, rolbypassrls: false });
  });

  it("hides every row from a query that is not scoped to a candidate", async () => {
    await seedTwoCandidates();
    expect(await prisma.application.count()).toBe(2);

    expect(await appPrisma.application.count()).toBe(0);
    expect(await appPrisma.applicationTask.count()).toBe(0);
    expect(await appPrisma.applicationActivity.count()).toBe(0);
  });

  it("refuses to insert an application without a candidate scope", async () => {
    const { alice } = await seedTwoCandidates();
    await expect(
      appPrisma.application.create({ data: { userId: alice.id, company: "Sneaky", role: "Engineer" } }),
    ).rejects.toThrow();
    expect(await prisma.application.count()).toBe(2);
  });

  it("shows a candidate only their own rows even when the query has no owner filter", async () => {
    const { alice } = await seedTwoCandidates();
    const seen = await withOwner(alice.id, async (tx) => ({
      applications: await tx.application.findMany({ select: { company: true, userId: true } }),
      tasks: await tx.applicationTask.findMany({ select: { userId: true } }),
      history: await tx.applicationActivity.findMany({ select: { userId: true } }),
    }));

    expect(seen.applications).toEqual([{ company: "Alice Co", userId: alice.id }]);
    expect(seen.tasks.every((t) => t.userId === alice.id)).toBe(true);
    expect(seen.history.length).toBeGreaterThan(0);
    expect(seen.history.every((a) => a.userId === alice.id)).toBe(true);
  });

  it("stops a candidate changing or deleting another candidate's rows", async () => {
    const { alice, bobApp } = await seedTwoCandidates();
    const result = await withOwner(alice.id, async (tx) => ({
      updated: await tx.application.updateMany({ where: { id: bobApp.id }, data: { company: "Hijacked" } }),
      deleted: await tx.application.deleteMany({ where: { id: bobApp.id } }),
      tasks: await tx.applicationTask.updateMany({ where: { applicationId: bobApp.id }, data: { title: "Hijacked" } }),
    }));

    expect(result).toEqual({ updated: { count: 0 }, deleted: { count: 0 }, tasks: { count: 0 } });
    expect(await prisma.application.findUniqueOrThrow({ where: { id: bobApp.id } })).toMatchObject({ company: "Bob Co" });
  });

  it("refuses rows written for another candidate", async () => {
    const { alice, bob, bobApp } = await seedTwoCandidates();

    await expect(
      withOwner(alice.id, (tx) => tx.application.create({ data: { userId: bob.id, company: "Planted", role: "Engineer" } })),
    ).rejects.toThrow();
    await expect(
      withOwner(alice.id, (tx) =>
        tx.applicationTask.create({ data: { userId: alice.id, applicationId: bobApp.id, title: "Planted" } }),
      ),
    ).rejects.toThrow();
    await expect(
      withOwner(alice.id, (tx) =>
        tx.applicationActivity.create({ data: { userId: alice.id, applicationId: bobApp.id, type: "NOTES_UPDATED" } }),
      ),
    ).rejects.toThrow();

    expect(await prisma.application.count()).toBe(2);
    expect(await prisma.applicationTask.count({ where: { title: "Planted" } })).toBe(0);
  });

  it("keeps history append-only, even for its owner", async () => {
    const { bob } = await seedTwoCandidates();
    const before = await prisma.applicationActivity.findMany({ where: { userId: bob.id }, orderBy: { id: "asc" } });

    const result = await withOwner(bob.id, async (tx) => ({
      updated: await tx.applicationActivity.updateMany({ data: { detail: "Rewritten" } }),
      deleted: await tx.applicationActivity.deleteMany({}),
    }));

    expect(result).toEqual({ updated: { count: 0 }, deleted: { count: 0 } });
    expect(await prisma.applicationActivity.findMany({ where: { userId: bob.id }, orderBy: { id: "asc" } })).toEqual(before);
  });

  it("still removes an application's history when the application is deleted", async () => {
    const { bob, bobApp } = await seedTwoCandidates();
    const res = await request(app).delete(`/api/v1/applications/${bobApp.id}`).set(auth(bob.token));
    expect(res.status).toBe(204);
    expect(await prisma.applicationActivity.count({ where: { applicationId: bobApp.id } })).toBe(0);
    expect(await prisma.applicationTask.count({ where: { applicationId: bobApp.id } })).toBe(0);
  });
});
