import bcrypt from "bcryptjs";
import { prisma } from "../database/neondb.js";
import { AppError, ConflictError } from "../lib/httpErrors.js";
import { isPrismaUniqueViolation } from "../lib/prismaErrors.js";
import {
  userCreateSchema,
  userIdParamSchema,
  userSignInSchema,
} from "../models/users.model.js";

const BCRYPT_COST = 12;

const DUMMY_PASSWORD_HASH =
  "$2b$12$dyaNLJjinIxv80z6CfPIFu35mNQ/sfUJKM5rwClaiqYsso2pe5HPO";

export type PublicUser = {
  id: number;
  name: string;
  email: string;
  createdAt: Date;
  updatedAt: Date;
};

function toPublicUser(row: {
  id: number;
  name: string;
  email: string;
  password: string;
  createdAt: Date;
  updatedAt: Date;
}): PublicUser {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

export async function signInUser(
  body: unknown,
): Promise<{ user: PublicUser }> {
  const input = userSignInSchema.parse(body);
  const row = await prisma.user.findUnique({
    where: { email: input.email },
  });
  const passwordHash = row?.password ?? DUMMY_PASSWORD_HASH;
  const passwordOk = await bcrypt.compare(input.password, passwordHash);
  if (!row || !passwordOk) {
    throw new AppError(
      401,
      "UNAUTHORIZED",
      "Invalid email or password.",
    );
  }
  return { user: toPublicUser(row) };
}

export async function findUserById(
  rawId: string | undefined,
): Promise<{ user: PublicUser }> {
  const id = userIdParamSchema.parse(rawId);
  const row = await prisma.user.findUnique({ where: { id } });
  if (!row) {
    throw new AppError(404, "NOT_FOUND", "User not found.");
  }
  return { user: toPublicUser(row) };
}

export async function createUser(
  body: unknown,
): Promise<{ user: PublicUser }> {
  const input = userCreateSchema.parse(body);
  const passwordHash = await bcrypt.hash(input.password, BCRYPT_COST);

  try {
    const user = await prisma.user.create({
      data: {
        name: input.name,
        email: input.email,
        password: passwordHash,
      },
    });
    return { user: toPublicUser(user) };
  } catch (error: unknown) {
    if (isPrismaUniqueViolation(error)) {
      const target = error.meta?.target;
      const isEmail =
        target !== undefined &&
        (Array.isArray(target)
          ? target.some((field) => String(field).toLowerCase().includes("email"))
          : String(target).toLowerCase().includes("email"));
      throw new ConflictError(
        isEmail
          ? "A user with this email already exists."
          : "This record conflicts with an existing unique constraint.",
      );
    }
    throw error;
  }
}
