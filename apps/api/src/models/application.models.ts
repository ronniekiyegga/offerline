import { z } from "zod";
import {
  type ApplicationStage,
  ApplicationStage as ApplicationStageValues,
  WorkMode as WorkModeValues,
} from "../../generated/prisma/enums.js";

export const ACTIVE_STAGES = [
  ApplicationStageValues.SAVED,
  ApplicationStageValues.APPLIED,
  ApplicationStageValues.SCREENING,
  ApplicationStageValues.INTERVIEWING,
  ApplicationStageValues.OFFER,
] as const;

export const CLOSED_STAGES = [
  ApplicationStageValues.ACCEPTED,
  ApplicationStageValues.REJECTED,
  ApplicationStageValues.WITHDRAWN,
] as const;

const ALL_STAGES = [...ACTIVE_STAGES, ...CLOSED_STAGES] as const;

export function isClosedStage(stage: ApplicationStage): boolean {
  return (CLOSED_STAGES as readonly ApplicationStage[]).includes(stage);
}

export function isBackwardMove(
  from: ApplicationStage,
  to: ApplicationStage,
): boolean {
  if (isClosedStage(to)) return false;
  if (isClosedStage(from)) return true;
  const order = ACTIVE_STAGES as readonly ApplicationStage[];
  return order.indexOf(to) < order.indexOf(from);
}

const maxLengthMessage = (max: number) => `Use at most ${String(max)} characters.`;

const requiredText = (max: number) =>
  z.string().trim().min(1, "This field is required.").max(max, maxLengthMessage(max));

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, maxLengthMessage(max))
    .optional()
    .transform((value) => (value === "" ? undefined : value));

const clearableText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, maxLengthMessage(max))
    .nullable()
    .optional()
    .transform((value) => (value === "" ? null : value));

const jobUrl = z
  .string()
  .trim()
  .max(2048)
  .url("Job link must be a full URL, for example https://…")
  .refine((value) => {
    try {
      const protocol = new URL(value).protocol;
      return protocol === "http:" || protocol === "https:";
    } catch {
      return false;
    }
  }, "Job link must start with http:// or https://");

export const dueDateSchema = z
  .string()
  .date("Due date must be a real calendar date in YYYY-MM-DD format.");

export const applicationIdParamSchema = z.coerce.number().int().positive();

export const applicationCreateSchema = z
  .object({
    company: requiredText(120),
    role: requiredText(160),
    jobUrl: jobUrl.optional().or(z.literal("").transform(() => undefined)),
    location: optionalText(120),
    workMode: z.nativeEnum(WorkModeValues).optional(),
    stage: z.enum(ACTIVE_STAGES).default(ApplicationStageValues.SAVED),
    nextStep: optionalText(200),
    nextStepDueDate: dueDateSchema.optional(),
    notes: optionalText(5000),
  })
  .strict()
  .superRefine((data, ctx) => {
    if (data.nextStepDueDate !== undefined && data.nextStep === undefined) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Add a next step before giving it a due date.",
        path: ["nextStepDueDate"],
      });
    }
  });

export type ApplicationCreateInput = z.infer<typeof applicationCreateSchema>;

export const applicationUpdateSchema = z
  .object({
    company: requiredText(120).optional(),
    role: requiredText(160).optional(),
    jobUrl: jobUrl.nullable().optional().or(z.literal("").transform(() => null)),
    location: clearableText(120),
    workMode: z.nativeEnum(WorkModeValues).nullable().optional(),
    notes: clearableText(5000),
  })
  .strict()
  .refine((value) => Object.keys(value).length > 0, {
    message: "Provide at least one field to update.",
  });

export type ApplicationUpdateInput = z.infer<typeof applicationUpdateSchema>;

export const stageChangeSchema = z
  .object({
    stage: z.enum(ALL_STAGES),
    expectedStage: z.enum(ALL_STAGES).optional(),
    reason: optionalText(500),
  })
  .strict();

export const nextStepSchema = z
  .object({
    title: requiredText(200),
    dueDate: dueDateSchema.nullable().optional(),
  })
  .strict();

export const applicationListQuerySchema = z
  .object({
    status: z.enum(["active", "closed", "all"]).default("all"),
  })
  .strip();

export const activityListQuerySchema = z
  .object({
    limit: z.coerce.number().int().min(1).max(100).default(50),
  })
  .strip();

export function toDateOnly(value: string): Date {
  return new Date(`${value}T00:00:00.000Z`);
}

export function fromDateOnly(value: Date | null): string | null {
  return value ? value.toISOString().slice(0, 10) : null;
}
