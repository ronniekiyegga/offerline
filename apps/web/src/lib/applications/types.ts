export const ACTIVE_STAGES = ["SAVED", "APPLIED", "SCREENING", "INTERVIEWING", "OFFER"] as const;
export const CLOSED_STAGES = ["ACCEPTED", "REJECTED", "WITHDRAWN"] as const;
export const ALL_STAGES = [...ACTIVE_STAGES, ...CLOSED_STAGES] as const;

export type ActiveStage = (typeof ACTIVE_STAGES)[number];
export type ClosedStage = (typeof CLOSED_STAGES)[number];
export type Stage = (typeof ALL_STAGES)[number];
export type WorkMode = "REMOTE" | "HYBRID" | "ONSITE";

export type NextStep = { id: number; title: string; dueDate: string | null };

export type Application = {
  id: number;
  company: string;
  role: string;
  jobUrl: string | null;
  location: string | null;
  workMode: WorkMode | null;
  stage: Stage;
  isClosed: boolean;
  notes: string | null;
  stageChangedAt: string;
  createdAt: string;
  updatedAt: string;
  nextStep: NextStep | null;
};

export type ActivityType =
  | "CREATED"
  | "STAGE_CHANGED"
  | "NEXT_STEP_SET"
  | "NEXT_STEP_COMPLETED"
  | "NOTES_UPDATED"
  | "DETAILS_UPDATED";

export type Activity = {
  id: number;
  applicationId: number;
  type: ActivityType;
  fromStage: Stage | null;
  toStage: Stage | null;
  reason: string | null;
  detail: string | null;
  createdAt: string;
};

export type ApplicationDetail = Application & { history: Activity[] };

export type ActivityWithApplication = Activity & {
  application: { id: number; company: string; role: string };
};

export type ApplicationDraft = {
  company: string;
  role: string;
  jobUrl?: string;
  location?: string;
  workMode?: WorkMode;
  stage: ActiveStage;
  nextStep?: string;
  nextStepDueDate?: string;
  notes?: string;
};

export type ApplicationPatch = Partial<{
  company: string;
  role: string;
  jobUrl: string | null;
  location: string | null;
  workMode: WorkMode | null;
  notes: string | null;
}>;

export const STAGE_LABEL: Record<Stage, string> = {
  SAVED: "Saved",
  APPLIED: "Applied",
  SCREENING: "Screening",
  INTERVIEWING: "Interviewing",
  OFFER: "Offer",
  ACCEPTED: "Accepted",
  REJECTED: "Rejected",
  WITHDRAWN: "Withdrawn",
};

export const STAGE_TONE: Record<Stage, string> = {
  SAVED: "text-stage-saved bg-stage-saved-tint",
  APPLIED: "text-stage-applied bg-stage-applied-tint",
  SCREENING: "text-stage-screening bg-stage-screening-tint",
  INTERVIEWING: "text-stage-interviewing bg-stage-interviewing-tint",
  OFFER: "text-stage-offer bg-stage-offer-tint",
  ACCEPTED: "text-stage-offer bg-stage-offer-tint",
  REJECTED: "text-stage-saved bg-stage-saved-tint",
  WITHDRAWN: "text-stage-saved bg-stage-saved-tint",
};

export const STAGE_DOT: Record<Stage, string> = {
  SAVED: "bg-stage-saved",
  APPLIED: "bg-stage-applied",
  SCREENING: "bg-stage-screening",
  INTERVIEWING: "bg-stage-interviewing",
  OFFER: "bg-stage-offer",
  ACCEPTED: "bg-stage-offer",
  REJECTED: "bg-stage-saved",
  WITHDRAWN: "bg-stage-saved",
};

export const WORK_MODE_LABEL: Record<WorkMode, string> = {
  REMOTE: "Remote",
  HYBRID: "Hybrid",
  ONSITE: "On-site",
};

export function isClosedStage(stage: Stage): stage is ClosedStage {
  return (CLOSED_STAGES as readonly Stage[]).includes(stage);
}

export function isBackwardMove(from: Stage, to: Stage): boolean {
  if (isClosedStage(to)) return false;
  if (isClosedStage(from)) return true;
  return ACTIVE_STAGES.indexOf(to as ActiveStage) < ACTIVE_STAGES.indexOf(from as ActiveStage);
}
