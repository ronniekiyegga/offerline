import {
  changeApplicationStage,
  completeNextStep,
  createApplication,
  deleteApplication,
  getApplication,
  listActivity,
  listApplications,
  setNextStep,
  updateApplication,
} from "../services/application.service.js";
import { withOwner } from "../lib/ownedHandler.js";

export const getApplicationList = withOwner(async (req, res, ownerId) => {
  const { records } = await listApplications(ownerId, req.query);
  res.status(200).json({ data: records });
});

export const getApplicationActivity = withOwner(async (req, res, ownerId) => {
  const { records } = await listActivity(ownerId, req.query);
  res.status(200).json({ data: records });
});

export const postApplication = withOwner(async (req, res, ownerId) => {
  const { record } = await createApplication(req.body, ownerId);
  res.status(201).json({ data: record });
});

export const getApplicationById = withOwner(async (req, res, ownerId) => {
  const { record } = await getApplication(req.params.id, ownerId);
  res.status(200).json({ data: record });
});

export const patchApplication = withOwner(async (req, res, ownerId) => {
  const { record } = await updateApplication(req.params.id, req.body, ownerId);
  res.status(200).json({ data: record });
});

export const postApplicationStage = withOwner(async (req, res, ownerId) => {
  const { record } = await changeApplicationStage(req.params.id, req.body, ownerId);
  res.status(200).json({ data: record });
});

export const putApplicationNextStep = withOwner(async (req, res, ownerId) => {
  const { record } = await setNextStep(req.params.id, req.body, ownerId);
  res.status(200).json({ data: record });
});

export const postApplicationNextStepComplete = withOwner(async (req, res, ownerId) => {
  const { record } = await completeNextStep(req.params.id, ownerId);
  res.status(200).json({ data: record });
});

export const deleteApplicationById = withOwner(async (req, res, ownerId) => {
  await deleteApplication(req.params.id, ownerId);
  res.status(204).end();
});
