import { Prisma } from "../../generated/prisma/client.js";

function logPrismaKnown(err: Prisma.PrismaClientKnownRequestError): void {
  const metaKeys =
    err.meta && typeof err.meta === "object"
      ? Object.keys(err.meta as Record<string, unknown>)
      : [];
  console.error("[Prisma]", {
    code: err.code,
    clientVersion: err.clientVersion,
    metaKeys,
  });
}

export function logRequestError(err: unknown): void {
  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    logPrismaKnown(err);
    return;
  }

  if (err instanceof Prisma.PrismaClientInitializationError) {
    console.error("[Prisma init]", {
      errorCode: err.errorCode,
      clientVersion: err.clientVersion,
    });
    return;
  }

  if (err instanceof AggregateError) {
    console.error("[AggregateError]", {
      name: err.name,
      count: err.errors.length,
      codes: err.errors.map((nested) =>
        nested instanceof Error ? nested.name : typeof nested,
      ),
    });
    return;
  }

  if (err instanceof Error) {
    console.error("[Error]", {
      name: err.name,
      message: err.message,
      stack: err.stack,
    });
    return;
  }

  console.error("[UnknownError]", { type: typeof err });
}
