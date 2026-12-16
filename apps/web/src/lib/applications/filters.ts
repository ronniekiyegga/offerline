import { dueState, localDateString } from "./dates";
import type { Application, Stage } from "./types";

export type SortKey = "due" | "updated" | "company" | "added";
export type FlagKey = "overdue" | "needs-step";

export const SORT_LABEL: Record<SortKey, string> = {
  due: "Next step due",
  updated: "Recently updated",
  company: "Company A–Z",
  added: "Date added",
};

export type FilterInput = {
  closed: boolean;
  query: string;
  stages: Stage[];
  flags: FlagKey[];
};

function matchesQuery(application: Application, query: string): boolean {
  const normalised = query.trim().toLowerCase();
  if (!normalised) return true;
  return [application.company, application.role, application.location, application.nextStep?.title, application.notes]
    .filter(Boolean)
    .some((field) => field!.toLowerCase().includes(normalised));
}

export function filterApplications(
  items: Application[],
  filters: FilterInput,
  today = localDateString(),
): Application[] {
  return items.filter((application) => {
    if (application.isClosed !== filters.closed) return false;
    if (filters.stages.length > 0 && !filters.stages.includes(application.stage)) return false;
    if (filters.flags.includes("overdue") && dueState(application.nextStep?.dueDate, today) !== "overdue") {
      return false;
    }
    if (filters.flags.includes("needs-step") && application.nextStep) return false;
    return matchesQuery(application, filters.query);
  });
}

export function sortApplications(items: Application[], sort: SortKey): Application[] {
  const copy = [...items];
  switch (sort) {
    case "updated":
      return copy.sort((left, right) => right.updatedAt.localeCompare(left.updatedAt));
    case "company":
      return copy.sort((left, right) =>
        left.company.localeCompare(right.company, "en", { sensitivity: "base" }),
      );
    case "added":
      return copy.sort((left, right) => right.createdAt.localeCompare(left.createdAt));
    case "due":
    default:
      return copy.sort((left, right) => {
        const dueRank = (application: Application) =>
          application.nextStep?.dueDate ? 0 : application.nextStep ? 1 : 2;
        const byRank = dueRank(left) - dueRank(right);
        if (byRank !== 0) return byRank;
        const leftDue = left.nextStep?.dueDate ?? "";
        const rightDue = right.nextStep?.dueDate ?? "";
        return leftDue.localeCompare(rightDue) || right.updatedAt.localeCompare(left.updatedAt);
      });
  }
}

export function needsAttention(items: Application[], today = localDateString()) {
  const active = items.filter((application) => !application.isClosed);
  const overdue = active.filter((application) => dueState(application.nextStep?.dueDate, today) === "overdue");
  const dueToday = active.filter((application) => dueState(application.nextStep?.dueDate, today) === "today");
  return { overdue, dueToday };
}
