import { Router } from "express";

import {
  deleteApplicationById,
  getApplicationActivity,
  getApplicationById,
  getApplicationList,
  patchApplication,
  postApplication,
  postApplicationNextStepComplete,
  postApplicationStage,
  putApplicationNextStep,
} from "../controllers/application.controller.js";
import { requireAuth } from "../middleware/auth.middleware.js";

import { withOwner } from "../lib/ownedHandler.js";
import { importApplicationsCsv, exportApplicationsCsv } from "../services/application-csv.service.js";

const applicationRouter = Router();

applicationRouter.use(requireAuth);

applicationRouter.get("/", getApplicationList);

applicationRouter.post("/", postApplication);

applicationRouter.get("/activity", getApplicationActivity);

applicationRouter.post("/import", withOwner(async (req, res, ownerId) => {
  res.json({ data: await importApplicationsCsv(req.body, ownerId) });
}));

applicationRouter.get("/export", withOwner(async (_req, res, ownerId) => {
  res.json({ data: await exportApplicationsCsv(ownerId) });
}));

applicationRouter.get("/:id", getApplicationById);

applicationRouter.patch("/:id", patchApplication);

applicationRouter.delete("/:id", deleteApplicationById);

applicationRouter.post("/:id/stage", postApplicationStage);

applicationRouter.put("/:id/next-step", putApplicationNextStep);

applicationRouter.post("/:id/next-step/complete", postApplicationNextStepComplete);

export default applicationRouter;
