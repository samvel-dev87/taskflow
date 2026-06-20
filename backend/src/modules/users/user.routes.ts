import { Router } from "express";
import { authenticate } from "@modules/auth/auth.middleware";
import { validate } from "@common/middleware/validate.middleware";
import * as userController from "./user.controller";
import { uploadAvatar } from "./user.middleware";
import {
  changePasswordSchema,
  updateProfileSchema,
  userIdParamSchema,
  workspaceUsersParamSchema,
} from "./user.schema";

const router = Router();

router.use(authenticate);

router.get("/me", userController.getMe);
router.patch("/me", validate(updateProfileSchema), userController.updateMe);
router.post("/me/avatar", uploadAvatar, userController.uploadAvatar);
router.patch("/me/password", validate(changePasswordSchema), userController.changePassword);

router.get(
  "/workspace/:workspaceId",
  validate(workspaceUsersParamSchema, "params"),
  userController.listWorkspaceProfiles,
);

router.get(
  "/:userId",
  validate(userIdParamSchema, "params"),
  userController.getPublicProfile,
);

export default router;
