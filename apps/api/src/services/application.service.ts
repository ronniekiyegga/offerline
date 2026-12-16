import { Prisma } from "../../generated/prisma/client.js";
import { withOwner } from "../database/ownerScope.js";
import { AppError } from "../lib/httpErrors.js";
import {
  CLOSED_STAGES,
  ACTIVE_STAGES,
  activityListQuerySchema,
  applicationCreateSchema,
  applicationIdParamSchema,
  applicationListQuerySchema,
  applicationUpdateSchema,
  fromDateOnly,
  isBackwardMove,
  isClosedStage,
  nextStepSchema,
  stageChangeSchema,
  toDateOnly,
} from "../models/application.models.js";
import type {
  PublicActivity,
  PublicActivityWithApplication,
  PublicApplication,
  PublicApplicationDetail,
} from "./application.public.js";

export type {
  PublicActivity,
  PublicActivityWithApplication,
  PublicApplication,
  PublicApplicationDetail,
  PublicNextStep,
} from "./application.public.js";

type Tx = Prisma.TransactionClient;

const openTaskInclude = {
  tasks: { where: { completedAt: null }, orderBy: { createdAt: "desc" }, take: 1 },
} as const satisfies Prisma.ApplicationInclude;

type ApplicationRow = Prisma.ApplicationGetPayload<{ include: typeof openTaskInclude }>;

const HISTORY_LIMIT = 100;

function toPublicApplication(row: ApplicationRow): PublicApplication {
  const task = row.tasks[0];
  return {
    id: row.id,
    company: row.company,
    role: row.role,
    jobUrl: row.jobUrl,
    location: row.location,
    workMode: row.workMode,
    stage: row.stage,
    isClosed: isClosedStage(row.stage),
    notes: row.notes,
    stageChangedAt: row.stageChangedAt,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    nextStep: task
      ? { id: task.id, title: task.title, dueDate: fromDateOnly(task.dueDate) }
      : null,
  };
}

function toPublicActivity(row: Prisma.ApplicationActivityGetPayload<object>): PublicActivity {
  return {
    id: row.id,
    applicationId: row.applicationId,
    type: row.type,
    fromStage: row.fromStage,
    toStage: row.toStage,
    reason: row.reason,
    detail: row.detail,
    createdAt: row.createdAt,
  };
}

function parseId(raw: string | string[] | undefined): number {
  return applicationIdParamSchema.parse(Array.isArray(raw) ? raw[0] : raw);
}

function notFound(): AppError {
  return new AppError(404, "NOT_FOUND", "Application not found.");
}

async function lockOwnedApplication(tx: Tx, id: number, ownerUserId: number): Promise<void> {
  const rows = await tx.$queryRaw<{ id: number }[]>`
    SELECT "id" FROM "Application" WHERE "id" = ${id} AND "userId" = ${ownerUserId} FOR UPDATE`;
  if (rows.length === 0) throw notFound();
}

async function findOpenTask(tx: Tx, applicationId: number, ownerUserId: number) {
  return tx.applicationTask.findFirst({
    where: { applicationId, userId: ownerUserId, completedAt: null },
    orderBy: { createdAt: "desc" },
  });
}

function touchApplication(tx: Tx, id: number, ownerUserId: number) {
  return tx.application.update({
    where: { id, userId: ownerUserId },
    data: { updatedAt: new Date() },
  });
}

async function loadDetail(
  db: Tx,
  id: number,
  ownerUserId: number,
): Promise<PublicApplicationDetail> {
  const row = await db.application.findFirst({
    where: { id, userId: ownerUserId },
    include: {
      ...openTaskInclude,
      activities: { orderBy: [{ createdAt: "desc" }, { id: "desc" }], take: HISTORY_LIMIT },
    },
  });
  if (!row) throw notFound();
  return { ...toPublicApplication(row), history: row.activities.map(toPublicActivity) };
}

const NEXT_STEP_DUE_MARKER = " (due ";

function describeNextStep(title: string, dueDate: string | null | undefined): string {
  return dueDate ? `${title}${NEXT_STEP_DUE_MARKER}${dueDate})` : title;
}

const DETAIL_FIELDS = ["company", "role", "jobUrl", "location", "workMode"] as const;

type DetailField = (typeof DETAIL_FIELDS)[number];

type DetailPatch = {
  company?: string;
  role?: string;
  jobUrl?: string | null;
  location?: string | null;
  workMode?: ApplicationRow["workMode"] | null;
  notes?: string | null;
};

function collectDetailChanges(
  patch: DetailPatch,
  existing: Pick<ApplicationRow, DetailField | "notes">,
): {
  data: Prisma.ApplicationUpdateInput;
  changedDetails: DetailField[];
  notesChanged: boolean;
} {
  const data: Prisma.ApplicationUpdateInput = {};
  const changedDetails: DetailField[] = [];

  for (const key of DETAIL_FIELDS) {
    const next = patch[key];
    if (next !== undefined && next !== existing[key]) {
      Object.assign(data, { [key]: next });
      changedDetails.push(key);
    }
  }

  const notesChanged = patch.notes !== undefined && patch.notes !== existing.notes;
  if (notesChanged) data.notes = patch.notes;

  return { data, changedDetails, notesChanged };
}

export async function listApplications(
  ownerUserId: number,
  rawQuery: unknown,
): Promise<{ records: PublicApplication[] }> {
  const { status } = applicationListQuerySchema.parse(rawQuery ?? {});
  const where: Prisma.ApplicationWhereInput = { userId: ownerUserId };
  if (status === "active") where.stage = { in: [...ACTIVE_STAGES] };
  if (status === "closed") where.stage = { in: [...CLOSED_STAGES] };

  const rows = await withOwner(ownerUserId, (tx) =>
    tx.application.findMany({
      where,
      include: openTaskInclude,
      orderBy: [{ updatedAt: "desc" }, { id: "desc" }],
    }),
  );
  return { records: rows.map(toPublicApplication) };
}

export async function getApplication(
  idRaw: string | string[] | undefined,
  ownerUserId: number,
): Promise<{ record: PublicApplicationDetail }> {
  const id = parseId(idRaw);
  return { record: await withOwner(ownerUserId, (tx) => loadDetail(tx, id, ownerUserId)) };
}

export async function createApplication(
  body: unknown,
  ownerUserId: number,
): Promise<{ record: PublicApplicationDetail }> {
  const input = applicationCreateSchema.parse(body);

  const record = await withOwner(ownerUserId, async (tx) => {
    const app = await tx.application.create({
      data: {
        userId: ownerUserId,
        company: input.company,
        role: input.role,
        jobUrl: input.jobUrl ?? null,
        location: input.location ?? null,
        workMode: input.workMode ?? null,
        stage: input.stage,
        notes: input.notes ?? null,
      },
    });
    await tx.applicationActivity.create({
      data: {
        applicationId: app.id,
        userId: ownerUserId,
        type: "CREATED",
        toStage: input.stage,
        detail: `${input.company} · ${input.role}`,
      },
    });
    if (input.nextStep) {
      await tx.applicationTask.create({
        data: {
          applicationId: app.id,
          userId: ownerUserId,
          title: input.nextStep,
          dueDate: input.nextStepDueDate ? toDateOnly(input.nextStepDueDate) : null,
        },
      });
      await tx.applicationActivity.create({
        data: {
          applicationId: app.id,
          userId: ownerUserId,
          type: "NEXT_STEP_SET",
          detail: describeNextStep(input.nextStep, input.nextStepDueDate),
        },
      });
    }
    return loadDetail(tx, app.id, ownerUserId);
  });

  return { record };
}

export async function updateApplication(
  idRaw: string | string[] | undefined,
  body: unknown,
  ownerUserId: number,
): Promise<{ record: PublicApplicationDetail }> {
  const id = parseId(idRaw);
  const patch = applicationUpdateSchema.parse(body);

  const record = await withOwner(ownerUserId, async (tx) => {
    await lockOwnedApplication(tx, id, ownerUserId);
    const existing = await tx.application.findFirst({ where: { id, userId: ownerUserId } });
    if (!existing) throw notFound();

    const { data, changedDetails, notesChanged } = collectDetailChanges(patch, existing);
    if (changedDetails.length === 0 && !notesChanged) {
      return loadDetail(tx, id, ownerUserId);
    }

    await tx.application.update({ where: { id, userId: ownerUserId }, data });
    if (changedDetails.length > 0) {
      await tx.applicationActivity.create({
        data: {
          applicationId: id,
          userId: ownerUserId,
          type: "DETAILS_UPDATED",
          detail: `Updated ${changedDetails.join(", ")}`,
        },
      });
    }
    if (notesChanged) {
      await tx.applicationActivity.create({
        data: { applicationId: id, userId: ownerUserId, type: "NOTES_UPDATED" },
      });
    }
    return loadDetail(tx, id, ownerUserId);
  });

  return { record };
}

export async function changeApplicationStage(
  idRaw: string | string[] | undefined,
  body: unknown,
  ownerUserId: number,
): Promise<{ record: PublicApplicationDetail }> {
  const id = parseId(idRaw);
  const { stage, reason, expectedStage } = stageChangeSchema.parse(body);

  const record = await withOwner(ownerUserId, async (tx) => {
    const existing = await tx.application.findFirst({
      where: { id, userId: ownerUserId },
      select: { stage: true },
    });
    if (!existing) throw notFound();
    if (expectedStage !== undefined && expectedStage !== existing.stage) {
      throw new AppError(409, "CONFLICT", "The application changed stage in another window. Refresh and try again.");
    }
    if (existing.stage === stage) {
      throw new AppError(400, "BAD_REQUEST", "The application is already in that stage.");
    }
    if (isBackwardMove(existing.stage, stage) && !reason) {
      throw new AppError(
        400,
        "REASON_REQUIRED",
        "Moving to an earlier stage needs a short reason.",
      );
    }

    const moved = await tx.application.updateMany({
      where: { id, userId: ownerUserId, stage: existing.stage },
      data: { stage, stageChangedAt: new Date() },
    });
    if (moved.count === 0) {
      throw new AppError(409, "CONFLICT", "The application changed stage at the same time. Refresh and try again.");
    }

    await tx.applicationActivity.create({
      data: {
        applicationId: id,
        userId: ownerUserId,
        type: "STAGE_CHANGED",
        fromStage: existing.stage,
        toStage: stage,
        reason: reason ?? null,
      },
    });
    return loadDetail(tx, id, ownerUserId);
  });

  return { record };
}

export async function setNextStep(
  idRaw: string | string[] | undefined,
  body: unknown,
  ownerUserId: number,
): Promise<{ record: PublicApplicationDetail }> {
  const id = parseId(idRaw);
  const { title, dueDate } = nextStepSchema.parse(body);

  const record = await withOwner(ownerUserId, async (tx) => {
    await lockOwnedApplication(tx, id, ownerUserId);
    const open = await findOpenTask(tx, id, ownerUserId);
    const data = { title, dueDate: dueDate ? toDateOnly(dueDate) : null };
    if (open) {
      await tx.applicationTask.update({ where: { id: open.id }, data });
    } else {
      await tx.applicationTask.create({
        data: { ...data, applicationId: id, userId: ownerUserId },
      });
    }
    await tx.applicationActivity.create({
      data: {
        applicationId: id,
        userId: ownerUserId,
        type: "NEXT_STEP_SET",
        detail: describeNextStep(title, dueDate),
      },
    });
    await touchApplication(tx, id, ownerUserId);
    return loadDetail(tx, id, ownerUserId);
  });

  return { record };
}

export async function completeNextStep(
  idRaw: string | string[] | undefined,
  ownerUserId: number,
): Promise<{ record: PublicApplicationDetail }> {
  const id = parseId(idRaw);

  const record = await withOwner(ownerUserId, async (tx) => {
    await lockOwnedApplication(tx, id, ownerUserId);
    const open = await findOpenTask(tx, id, ownerUserId);
    if (!open) {
      throw new AppError(404, "NOT_FOUND", "This application has no open next step.");
    }
    await tx.applicationTask.update({
      where: { id: open.id },
      data: { completedAt: new Date() },
    });
    await tx.applicationActivity.create({
      data: {
        applicationId: id,
        userId: ownerUserId,
        type: "NEXT_STEP_COMPLETED",
        detail: open.title,
      },
    });
    await touchApplication(tx, id, ownerUserId);
    return loadDetail(tx, id, ownerUserId);
  });

  return { record };
}

export async function deleteApplication(
  idRaw: string | string[] | undefined,
  ownerUserId: number,
): Promise<void> {
  const id = parseId(idRaw);
  const result = await withOwner(ownerUserId, (tx) =>
    tx.application.deleteMany({ where: { id, userId: ownerUserId } }),
  );
  if (result.count === 0) throw notFound();
}

export async function listActivity(
  ownerUserId: number,
  rawQuery: unknown,
): Promise<{ records: PublicActivityWithApplication[] }> {
  const { limit } = activityListQuerySchema.parse(rawQuery ?? {});
  const rows = await withOwner(ownerUserId, (tx) =>
    tx.applicationActivity.findMany({
      where: { userId: ownerUserId },
      include: { application: { select: { id: true, company: true, role: true } } },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      take: limit,
    }),
  );
  return {
    records: rows.map((row) => ({ ...toPublicActivity(row), application: row.application })),
  };
}
