import { neonConfig } from "@neondatabase/serverless";
import { PrismaNeon } from "@prisma/adapter-neon";
import { PrismaPg } from "@prisma/adapter-pg";
import WebSocket from "ws";
import { PrismaClient } from "../../generated/prisma/client.js";
import { env } from "../config/env.js";

if (!env.DATABASE_URL) {
  throw new Error(
    "Missing DATABASE_URL — set it in .env or .env.<development|production>.local.",
  );
}

export function usesNeonDriver(url: string): boolean {
  let hostname: string;
  try {
    hostname = new URL(url).hostname.toLowerCase();
  } catch {
    throw new Error("DATABASE_URL is not a valid URL (expected postgresql://…).");
  }
  return hostname.endsWith(".neon.tech");
}

function createAdapter(url: string) {
  if (usesNeonDriver(url)) {
    neonConfig.webSocketConstructor = WebSocket;
    return new PrismaNeon({ connectionString: url });
  }
  return new PrismaPg({ connectionString: url });
}

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const prisma =
  globalForPrisma.prisma ?? new PrismaClient({ adapter: createAdapter(env.DATABASE_URL) });

if (env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}

async function connectDatabase(): Promise<void> {
  try {
    await prisma.$connect();
    await prisma.$queryRaw`SELECT 1`;
    console.log(`Connected to database in ${env.NODE_ENV} mode`);
  } catch (error) {
    console.error("Failed to connect to the database", error);
    throw error;
  }
}

export default connectDatabase;
