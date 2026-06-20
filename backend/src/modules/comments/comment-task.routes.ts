import { Router } from "express";
import { validate } from "@common/middleware/validate.middleware";
import * as commentController from "./comment.controller";
import { createCommentSchema, listCommentsQuerySchema } from "./comment.schema";

const router = Router({ mergeParams: true });

router.get("/", validate(listCommentsQuerySchema, "query"), commentController.list);
router.post("/", validate(createCommentSchema), commentController.create);

export default router;
