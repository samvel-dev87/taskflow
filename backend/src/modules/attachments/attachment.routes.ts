import { Router } from "express";
import { authenticate } from "@modules/auth/auth.middleware";
import { validate } from "@common/middleware/validate.middleware";
import * as attachmentController from "./attachment.controller";
import { attachmentParamSchema } from "./attachment.schema";

const router = Router();

router.use(authenticate);

router.delete(
  "/:attachmentId",
  validate(attachmentParamSchema, "params"),
  attachmentController.remove,
);

export default router;
