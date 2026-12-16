import { findUserById } from "../services/user.service.js";
import { AppError } from "../lib/httpErrors.js";
import { withOwner } from "../lib/ownedHandler.js";
import { userIdParamSchema } from "../models/users.model.js";

export const getMe = withOwner(async (_req, res, ownerId) => {
  const { user } = await findUserById(String(ownerId));
  res.status(200).json({ data: user });
});

export const getUser = withOwner(async (req, res, ownerId) => {
  const rawId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const requestedId = userIdParamSchema.parse(rawId);
  if (ownerId !== requestedId) {
    throw new AppError(
      403,
      "FORBIDDEN",
      "You can only access your own user profile.",
    );
  }
  const { user } = await findUserById(rawId);
  res.status(200).json({ data: user });
});
