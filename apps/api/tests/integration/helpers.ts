import request from "supertest";
import type { Express } from "express";
import { createApp } from "../../src/app.js";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../../generated/prisma/client.js";

export const app: Express = createApp();

/**
 * A maintenance client for test setup and assertions. It sets app.bypass_rls so it can
 * see every candidate's rows; the API itself never sets that and stays subject to the
 * row-level security policies.
 */
export const prisma = new PrismaClient({
  adapter: new PrismaPg({
    connectionString: process.env.DATABASE_URL,
    options: "-c app.bypass_rls=on",
  }),
});

export async function resetDatabase(): Promise<void> {
  await prisma.$executeRawUnsafe(
    'TRUNCATE TABLE "ApplicationActivity", "ApplicationTask", "Application", "Subscription", "User" RESTART IDENTITY CASCADE',
  );
}

let userCounter = 0;

export async function signUp(name = "Candidate"): Promise<{ id: number; token: string }> {
  userCounter += 1;
  const res = await request(app)
    .post("/api/v1/auth/sign-up")
    .send({
      name,
      email: `candidate-${userCounter}-${Date.now()}@example.com`,
      password: "correct-horse-battery-staple",
    });
  if (res.status !== 201) {
    throw new Error(`sign-up failed: ${res.status} ${JSON.stringify(res.body)}`);
  }
  return { id: res.body.data.user.id as number, token: res.body.data.token as string };
}

export function auth(token: string): { Authorization: string } {
  return { Authorization: `Bearer ${token}` };
}

