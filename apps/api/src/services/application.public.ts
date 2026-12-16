import type {
  ApplicationActivityType,
  ApplicationStage,
} from "../../generated/prisma/enums.js";

export type PublicNextStep = {
  id: number;
  title: string;
  dueDate: string | null;
};

export type PublicApplication = {
  id: number;
  company: string;
  role: string;
  jobUrl: string | null;
  location: string | null;
  workMode: string | null;
  stage: ApplicationStage;
  isClosed: boolean;
  notes: string | null;
  stageChangedAt: Date;
  createdAt: Date;
  updatedAt: Date;
  nextStep: PublicNextStep | null;
};

export type PublicActivity = {
  id: number;
  applicationId: number;
  type: ApplicationActivityType;
  fromStage: ApplicationStage | null;
  toStage: ApplicationStage | null;
  reason: string | null;
  detail: string | null;
  createdAt: Date;
};

export type PublicApplicationDetail = PublicApplication & {
  history: PublicActivity[];
};

export type PublicActivityWithApplication = PublicActivity & {
  application: { id: number; company: string; role: string };
};
