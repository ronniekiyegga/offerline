import { z } from "zod";
import { applicationCreateSchema, ACTIVE_STAGES, CLOSED_STAGES } from "../models/application.models.js";
import { AppError } from "./httpErrors.js";

export const CSV_MAX_BYTES = 1024 * 1024;
export const CSV_MAX_ROWS = 500;
export const CSV_FIELDS = ["company", "role", "jobUrl", "location", "workMode", "stage", "notes", "nextStep", "nextStepDueDate"] as const;
const VERSION = "offerlineCsvVersion";
const stageSchema = z.enum([...ACTIVE_STAGES, ...CLOSED_STAGES]);
export type CsvApplication = Omit<z.infer<typeof applicationCreateSchema>, "stage"> & { stage: z.infer<typeof stageSchema> };
export type CsvRow = { row: number; company: string; role: string; errors: string[]; input?: CsvApplication };

function invalid(message: string): never {
  throw new AppError(400, "INVALID_CSV", message);
}

export function parseCsv(text: string): string[][] {
  if (Buffer.byteLength(text, "utf8") > CSV_MAX_BYTES) invalid("CSV files must be 1 MB or smaller.");
  const source = text.replace(/^\uFEFF/, "");
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let quoted = false;
  let closed = false;
  function endField() { row.push(field); field = ""; closed = false; }
  function endRow() {
    endField();
    if (row.some((cell) => cell !== "")) rows.push(row);
    row = [];
    if (rows.length > CSV_MAX_ROWS + 1) invalid(`Import at most ${CSV_MAX_ROWS} applications at a time.`);
  }
  for (let i = 0; i < source.length; i++) {
    const char = source[i];
    if (quoted) {
      if (char === '"') {
        if (source[i + 1] === '"') { field += '"'; i++; }
        else { quoted = false; closed = true; }
      } else field += char;
    } else if (char === ",") endField();
    else if (char === "\r" || char === "\n") {
      if (char === "\r" && source[i + 1] === "\n") i++;
      endRow();
    } else if (char === '"' && field === "" && !closed) quoted = true;
    else {
      if (closed || char === '"') invalid("Malformed CSV: check the quotes around each field.");
      field += char;
    }
  }
  if (quoted) invalid("Malformed CSV: a quoted field was not closed.");
  if (field !== "" || closed || row.length) endRow();
  return rows;
}

export function readApplicationsCsv(csv: string): CsvRow[] {
  const [rawHeaders, ...records] = parseCsv(csv);
  if (!rawHeaders) invalid("Choose a CSV containing a header and application rows.");
  const headers = rawHeaders.map((header) => header.trim());
  const allowed: readonly string[] = [...CSV_FIELDS, VERSION];
  if (new Set(headers).size !== headers.length) invalid("CSV headers must not be repeated.");
  if (headers.some((header) => !allowed.includes(header))) invalid(`Supported columns: ${CSV_FIELDS.join(", ")}.`);
  if (!headers.includes("company") || !headers.includes("role")) invalid("The company and role columns are required.");
  if (!records.length) invalid("The CSV has no application rows.");
  return records.map((values, index) => {
    const raw = Object.fromEntries(headers.map((header, i) => [header, values[i] ?? ""]));
    const errors: string[] = [];
    if (values.length !== headers.length) errors.push("The number of fields does not match the header.");
    if (headers.includes(VERSION) && raw[VERSION] !== "1") errors.push("Unsupported Offerline CSV version.");
    if (raw[VERSION] === "1") {
      for (const key of CSV_FIELDS) if (raw[key]?.startsWith("'")) raw[key] = raw[key].slice(1);
    }
    const stage = stageSchema.safeParse(raw.stage?.trim().toUpperCase() || "SAVED");
    const parsed = applicationCreateSchema.safeParse({
      ...Object.fromEntries(CSV_FIELDS.filter((key) => key !== "stage").map((key) => [key, raw[key] || undefined])),
      workMode: raw.workMode?.trim().toUpperCase() || undefined,
      stage: "SAVED",
    });
    if (!stage.success) errors.push("stage: use SAVED, APPLIED, SCREENING, INTERVIEWING, OFFER, ACCEPTED, REJECTED or WITHDRAWN.");
    if (!parsed.success) errors.push(...parsed.error.issues.map((issue) => `${issue.path.join(".")}: ${issue.message}`));
    return { row: index + 2, company: raw.company ?? "", role: raw.role ?? "", errors,
      ...(parsed.success && stage.success && !errors.length ? { input: { ...parsed.data, stage: stage.data } } : {}) };
  });
}

export function applicationIdentity(input: { company: string; role: string; jobUrl?: string | null }): string {
  return JSON.stringify([input.company.trim().toLowerCase(), input.role.trim().toLowerCase(), input.jobUrl?.trim() || ""]);
}

export function writeApplicationsCsv(records: Record<typeof CSV_FIELDS[number], string | null | undefined>[]): string {
  const cell = (value: string) => {
    const safe = /^[\s]*[=+@-]/.test(value) || /^[\t\r\n']/.test(value) ? `'${value}` : value;
    return `"${safe.replaceAll('"', '""')}"`;
  };
  return "\uFEFF" + [ [...CSV_FIELDS, VERSION].join(","), ...records.map((record) =>
    [...CSV_FIELDS.map((key) => cell(record[key] ?? "")), "1"].join(",")) ].join("\r\n") + "\r\n";
}
