import { z } from "zod";
import { withOwner } from "../database/ownerScope.js";
import { AppError } from "../lib/httpErrors.js";
import { applicationIdentity, readApplicationsCsv, writeApplicationsCsv, type CsvRow } from "../lib/application-csv.js";
import { fromDateOnly, toDateOnly } from "../models/application.models.js";

const importSchema = z.object({ csv: z.string(), commit: z.boolean().default(false) }).strict();

function preview(rows: CsvRow[], existing: { company: string; role: string; jobUrl: string | null }[]) {
  const seen = new Set(existing.map(applicationIdentity));
  return rows.map(({ input, ...row }) => {
    const key = input ? applicationIdentity(input) : null;
    const status = !input ? "invalid" : seen.has(key!) ? "duplicate" : "new";
    if (key) seen.add(key);
    return { ...row, status, input };
  });
}

export async function importApplicationsCsv(body: unknown, ownerId: number) {
  const { csv, commit } = importSchema.parse(body);
  const rows = readApplicationsCsv(csv);
  return withOwner(ownerId, async (tx) => {
    if (commit) await tx.$queryRaw`SELECT "id" FROM "User" WHERE "id" = ${ownerId} FOR UPDATE`;
    const existing = await tx.application.findMany({ where: { userId: ownerId }, select: { company: true, role: true, jobUrl: true } });
    const checked = preview(rows, existing);
    if (commit && checked.some((row) => row.status === "invalid")) {
      throw new AppError(400, "INVALID_CSV", "Fix every invalid row before importing. No applications were added.");
    }
    const additions = checked.flatMap((row) => row.status === "new" && row.input ? [row.input] : []);
    if (commit && additions.length) {
      const created = await tx.application.createManyAndReturn({ data: additions.map((input) => ({
        userId: ownerId, company: input.company, role: input.role, jobUrl: input.jobUrl ?? null,
        location: input.location ?? null, workMode: input.workMode ?? null, stage: input.stage, notes: input.notes ?? null,
      })) });
      const inputs = new Map(additions.map((input) => [applicationIdentity(input), input]));
      await tx.applicationActivity.createMany({ data: created.map((app) => ({
        applicationId: app.id, userId: ownerId, type: "CREATED", toStage: app.stage,
        detail: `${app.company} · ${app.role}`,
      })) });
      const tasks = created.flatMap((app) => {
        const input = inputs.get(applicationIdentity(app))!;
        return input.nextStep ? [{ applicationId: app.id, userId: ownerId, title: input.nextStep,
          dueDate: input.nextStepDueDate ? toDateOnly(input.nextStepDueDate) : null }] : [];
      });
      if (tasks.length) {
        await tx.applicationTask.createMany({ data: tasks });
        await tx.applicationActivity.createMany({ data: tasks.map((task) => ({
          applicationId: task.applicationId, userId: ownerId, type: "NEXT_STEP_SET",
          detail: task.dueDate ? `${task.title} (due ${fromDateOnly(task.dueDate)})` : task.title,
        })) });
      }
    }
    return { rows: checked.map(({ input: _input, ...row }) => row),
      added: commit ? additions.length : 0, ready: additions.length,
      duplicates: checked.filter((row) => row.status === "duplicate").length,
      invalid: checked.filter((row) => row.status === "invalid").length };
  });
}

export async function exportApplicationsCsv(ownerId: number) {
  const records = await withOwner(ownerId, (tx) => tx.application.findMany({ where: { userId: ownerId }, orderBy: { id: "asc" },
    include: { tasks: { where: { completedAt: null }, orderBy: { createdAt: "desc" }, take: 1 } } }));
  return { csv: writeApplicationsCsv(records.map((record) => ({ ...record,
    nextStep: record.tasks[0]?.title, nextStepDueDate: fromDateOnly(record.tasks[0]?.dueDate ?? null),
  }))) };
}
