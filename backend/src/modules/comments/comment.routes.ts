import { Router } from "express";
import { authenticate } from "@modules/auth/auth.middleware";
import { validate } from "@common/middleware/validate.middleware";
import * as commentController from "./comment.controller";
import { commentParamSchema, updateCommentSchema } from "./comment.schema";

const router = Router();

router.use(authenticate);

router.patch(
  "/:commentId",
  validate(commentParamSchema, "params"),
  validate(updateCommentSchema),
  commentController.update,
);

router.delete("/:commentId", validate(commentParamSchema, "params"), commentController.remove);

export default router;
