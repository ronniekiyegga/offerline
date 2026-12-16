import type { Request, RequestHandler } from "express";
import arcjet, { tokenBucket } from "@arcjet/node";
import { env } from "../config/env.js";
import { forwardedClientIp } from "../lib/forwardedClientIp.js";
import { AppError } from "../lib/httpErrors.js";
import { logRequestError } from "../lib/logRequestError.js";

type LimitDecision = { isDenied(): boolean; isErrored(): boolean };

type LimiterOptions = {
  protect: (req: Request) => Promise<LimitDecision>;
  deniedMessage: string;
  failClosed: boolean;
};

export function createLimiter({
  protect,
  deniedMessage,
  failClosed,
}: LimiterOptions): RequestHandler {
  return async (req, _res, next) => {
    try {
      const decision = await protect(req);
      if (decision.isDenied()) {
        next(new AppError(429, "RATE_LIMITED", deniedMessage));
        return;
      }
      if (decision.isErrored()) {
        throw new Error("The rate limiter could not reach a decision.");
      }
      next();
    } catch (error) {
      logRequestError(error);
      next(
        failClosed
          ? new AppError(
              503,
              "RATE_LIMIT_UNAVAILABLE",
              "Authentication is temporarily unavailable. Try again shortly.",
            )
          : undefined,
      );
    }
  };
}

const passThrough: RequestHandler = (_req, _res, next) => {
  next();
};

function arcjetLimiter(
  bucket: { refillRate: number; capacity: number },
  options: Omit<LimiterOptions, "protect">,
): RequestHandler {
  if (process.env.VITEST === "true" || !env.ARCJET_KEY) return passThrough;

  const client = arcjet({
    key: env.ARCJET_KEY,
    characteristics: ["ip.src"],
    rules: [tokenBucket({ mode: "LIVE", interval: "1m", ...bucket })],
  });

  return createLimiter({
    ...options,
    protect: (req) => {
      const ipSrc = forwardedClientIp(req.headers, env.WEB_PROXY_SECRET);
      return client.protect(req, { requested: 1, ...(ipSrc ? { ipSrc } : {}) });
    },
  });
}

export const arcjetAuthLimiter = arcjetLimiter(
  { refillRate: 8, capacity: 24 },
  {
    deniedMessage: "Too many authentication attempts; try again later.",
    failClosed: true,
  },
);

export const arcjetApiLimiter = arcjetLimiter(
  { refillRate: 60, capacity: 200 },
  {
    deniedMessage: "Rate limit exceeded. Try again later.",
    failClosed: false,
  },
);
