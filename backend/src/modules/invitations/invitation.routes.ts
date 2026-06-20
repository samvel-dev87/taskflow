import { Router } from "express";
import { authenticate } from "@modules/auth/auth.middleware";
import { validate } from "@common/middleware/validate.middleware";
import * as invitationController from "./invitation.controller";
import {
  acceptInvitationSchema,
  invitationIdParamSchema,
  invitationTokenQuerySchema,
  pendingByEmailQuerySchema,
} from "./invitation.schema";

const router = Router();

router.get(
  "/pending-by-email",
  validate(pendingByEmailQuerySchema, "query"),
  invitationController.pendingByEmail,
);

router.get(
  "/preview",
  validate(invitationTokenQuerySchema, "query"),
  invitationController.preview,
);

router.get("/mine", authenticate, invitationController.listMine);

router.post(
  "/accept",
  authenticate,
  validate(acceptInvitationSchema),
  invitationController.accept,
);

router.post(
  "/:invitationId/accept",
  authenticate,
  validate(invitationIdParamSchema, "params"),
  invitationController.acceptById,
);

export default router;
