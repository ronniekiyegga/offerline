import { Prisma } from "../../generated/prisma/client.js";

export function isPrismaKnownRequestError(
  error: unknown,
): error is Prisma.PrismaClientKnownRequestError {
  return error instanceof Prisma.PrismaClientKnownRequestError;
}

export function isPrismaUniqueViolation(
  error: unknown,
): error is Prisma.PrismaClientKnownRequestError {
  return isPrismaKnownRequestError(error) && error.code === "P2002";
}

export function isPrismaTableDoesNotExist(
  error: unknown,
): error is Prisma.PrismaClientKnownRequestError {
  return isPrismaKnownRequestError(error) && error.code === "P2021";
}
