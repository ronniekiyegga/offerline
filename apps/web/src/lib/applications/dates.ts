const DAY_MS = 86_400_000;

export function localDateString(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function dayNumber(value: string): number {
  const [year, month, day] = value.split("-").map(Number);
  return Date.UTC(year ?? 1970, (month ?? 1) - 1, day ?? 1) / DAY_MS;
}

export function daysUntil(dueDate: string, today: string = localDateString()): number {
  return dayNumber(dueDate) - dayNumber(today);
}

export type DueState = "overdue" | "today" | "upcoming" | "none";

export function dueState(dueDate: string | null | undefined, today?: string): DueState {
  if (!dueDate) return "none";
  const days = daysUntil(dueDate, today);
  if (days < 0) return "overdue";
  if (days === 0) return "today";
  return "upcoming";
}

const shortDay = new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });

export function formatDueDate(dueDate: string): string {
  return shortDay.format(new Date(`${dueDate}T00:00:00Z`)).replace(",", "");
}

export function dueLabel(dueDate: string | null | undefined, today?: string): string {
  if (!dueDate) return "No due date";
  const days = daysUntil(dueDate, today);
  if (days < 0) return `Overdue ${-days}d`;
  if (days === 0) return "Today";
  return formatDueDate(dueDate);
}

export function timeInStage(stageChangedAt: string, now: Date = new Date()): string {
  const days = Math.floor(dayNumber(localDateString(now)) - dayNumber(localDateString(new Date(stageChangedAt))));
  return days <= 0 ? "Moved today" : `${days}d in stage`;
}

const timestamp = new Intl.DateTimeFormat("en-GB", {
  weekday: "short",
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
});

export function formatTimestamp(value: string): string {
  return timestamp.format(new Date(value));
}
