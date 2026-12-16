import type { NextFunction, Request, Response } from "express";
import { AppError } from "./httpErrors.js";

export function requireAuthUserId(req: Request): number {
  const id = req.authUserId;
  if (id === undefined) {
    throw new AppError(
      500,
      "INTERNAL_ERROR",
      "Authentication context was not set.",
    );
  }
  return id;
}

type OwnedRun = (
  req: Request,
  res: Response,
  ownerId: number,
) => Promise<void>;

export type OwnedHandler = (
  req: Request,
  res: Response,
  next: NextFunction,
) => Promise<void>;

export function withOwner(run: OwnedRun): OwnedHandler {
  return async (req, res, next) => {
    try {
      await run(req, res, requireAuthUserId(req));
    } catch (error) {
      next(error);
    }
  };
}
