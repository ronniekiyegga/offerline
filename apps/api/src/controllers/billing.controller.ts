import {
  cancelSubscriptionForOwner,
  subscribe,
  deleteSubscriptionForOwner,
  getSubscriptionForOwner,
  listSubscriptionsForOwner,
  listUpcomingRenewals,
  updateSubscription,
} from "../services/billing.service.js";
import { withOwner } from "../lib/ownedHandler.js";

export const getBillingList = withOwner(async (_req, res, ownerId) => {
  const { records } = await listSubscriptionsForOwner(ownerId);
  res.status(200).json({ data: records });
});

export const getUpcomingRenewals = withOwner(async (_req, res, ownerId) => {
  const { records } = await listUpcomingRenewals(ownerId);
  res.status(200).json({ data: records });
});

export const postSubscribe = withOwner(async (req, res, ownerId) => {
  const { record } = await subscribe(req.body, ownerId);
  res.status(201).json({ data: record });
});

export const getBillingById = withOwner(async (req, res, ownerId) => {
  const { record } = await getSubscriptionForOwner(req.params.id, ownerId);
  res.status(200).json({ data: record });
});

export const putBillingById = withOwner(async (req, res, ownerId) => {
  const { record } = await updateSubscription(req.params.id, req.body, ownerId);
  res.status(200).json({ data: record });
});

export const putBillingCancel = withOwner(async (req, res, ownerId) => {
  const { record } = await cancelSubscriptionForOwner(req.params.id, ownerId);
  res.status(200).json({ data: record });
});

export const deleteBilling = withOwner(async (req, res, ownerId) => {
  await deleteSubscriptionForOwner(req.params.id, ownerId);
  res.status(204).send();
});
