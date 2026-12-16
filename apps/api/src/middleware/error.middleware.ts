import type { ErrorRequestHandler, Response } from "express";
import { ZodError } from "zod";
import { AppError } from "../lib/httpErrors.js";
import { logRequestError } from "../lib/logRequestError.js";
import {
  isPrismaTableDoesNotExist,
  isPrismaUniqueViolation,
} from "../lib/prismaErrors.js";

function sendInternal(res: Response): void {
  res.status(500).json({
    error: {
      code: "INTERNAL_ERROR",
      message: "An unexpected error occurred",
    },
  });
}

export const errorMiddleware: ErrorRequestHandler = (
  err: unknown,
  _req,
  res,
  next,
): void => {
  if (res.headersSent) {
    next(err);
    return;
  }

  if (err instanceof ZodError) {
    res.status(400).json({
      error: {
        code: "VALIDATION_ERROR",
        message: "Invalid request body",
        details: err.flatten(),
      },
    });
    return;
  }

  if (err instanceof Error && "status" in err) {
    const status = (err as Error & { status?: unknown }).status;
    if (status === 400 || status === 413) {
      res.status(status).json({
        error: {
          code: status === 413 ? "PAYLOAD_TOO_LARGE" : "INVALID_JSON",
          message:
            status === 413
              ? "Request body exceeds the allowed size limit."
              : "Request body contains invalid JSON.",
        },
      });
      return;
    }
  }

  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      error: {
        code: err.code,
        message: err.message,
        ...(err.details !== undefined ? { details: err.details } : {}),
      },
    });
    return;
  }

  if (isPrismaUniqueViolation(err)) {
    logRequestError(err);
    res.status(409).json({
      error: {
        code: "CONFLICT",
        message: "A record with this unique value already exists.",
      },
    });
    return;
  }

  if (isPrismaTableDoesNotExist(err)) {
    logRequestError(err);
    res.status(503).json({
      error: {
        code: "SCHEMA_NOT_APPLIED",
        message: "The service is temporarily unavailable. Please try again later.",
      },
    });
    return;
  }

  logRequestError(err);
  sendInternal(res);
};
