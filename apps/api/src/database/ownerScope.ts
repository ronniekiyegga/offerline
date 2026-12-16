import type { Prisma } from "../../generated/prisma/client.js";
import { prisma } from "./neondb.js";

export type OwnerTx = Prisma.TransactionClient;

/**
 * Runs `fn` in a transaction whose PostgreSQL session is scoped to one candidate.
 *
 * The application tables have row-level security policies that compare each row's
 * "userId" with the transaction-local `app.user_id` setting. Every read and write of
 * those tables must go through this helper; a query that skips it sees no rows and
 * cannot insert any, so a forgotten owner filter fails closed instead of leaking data.
 */
export function withOwner<T>(ownerUserId: number, fn: (tx: OwnerTx) => Promise<T>): Promise<T> {
  if (!Number.isSafeInteger(ownerUserId) || ownerUserId <= 0) {
    throw new Error("withOwner needs a positive integer user id.");
  }
  return prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT set_config('app.user_id', ${String(ownerUserId)}, true)`;
    return fn(tx);
  });
}
