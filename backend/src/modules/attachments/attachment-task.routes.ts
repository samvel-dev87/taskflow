import { Router } from "express";
import { validate } from "@common/middleware/validate.middleware";
import * as attachmentController from "./attachment.controller";
import { listAttachmentsQuerySchema } from "./attachment.schema";
import { uploadAttachment } from "./attachment.middleware";

const router = Router({ mergeParams: true });

router.get("/", validate(listAttachmentsQuerySchema, "query"), attachmentController.list);
router.post("/", uploadAttachment, attachmentController.upload);

export default router;
