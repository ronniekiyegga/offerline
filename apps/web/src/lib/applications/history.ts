import { formatDueDate } from "./dates";
import { STAGE_LABEL, type Activity } from "./types";

const NEXT_STEP_DUE_MARKER = " (due ";

function isDateOnly(value: string): boolean {
  if (value.length !== 10 || value[4] !== "-" || value[7] !== "-") return false;
  const year = Number(value.slice(0, 4));
  const month = Number(value.slice(5, 7));
  const day = Number(value.slice(8, 10));
  if (![year, month, day].every((part) => Number.isInteger(part))) return false;
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

function readableStep(detail: string | null): string {
  if (!detail) return "";
  if (!detail.endsWith(")")) return detail;
  const start = detail.lastIndexOf(NEXT_STEP_DUE_MARKER);
  if (start < 0) return detail;
  const date = detail.slice(start + NEXT_STEP_DUE_MARKER.length, -1);
  if (!isDateOnly(date)) return detail;
  return `${detail.slice(0, start)} · due ${formatDueDate(date)}`;
}

export function describeActivity(item: Activity): string {
  switch (item.type) {
    case "CREATED":
      return "Application created";
    case "STAGE_CHANGED":
      return `Stage changed: ${item.fromStage ? STAGE_LABEL[item.fromStage] : "?"} → ${item.toStage ? STAGE_LABEL[item.toStage] : "?"}`;
    case "NEXT_STEP_SET":
      return `Next step set: ${readableStep(item.detail)}`;
    case "NEXT_STEP_COMPLETED":
      return `Next step done: ${item.detail ?? ""}`;
    case "NOTES_UPDATED":
      return "Notes updated";
    case "DETAILS_UPDATED":
      return item.detail ?? "Details updated";
  }
}
