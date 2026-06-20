import type { Request, Response } from "express";
import { asyncHandler } from "@common/utils/async-handler.util";
import { sendCreated, sendNoContent, sendSuccess } from "@common/utils/api-response.util";
import * as attachmentService from "./attachment.service";
import type { ListAttachmentsQuery } from "./attachment.types";

export const list = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const result = await attachmentService.listAttachments(
    req.params["taskId"]!,
    req.user!.sub,
    req.query as ListAttachmentsQuery,
  );
  sendSuccess(res, result, "Attachments retrieved successfully");
});

export const upload = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const attachment = await attachmentService.uploadAttachment(
    req.params["taskId"]!,
    req.user!.sub,
    req.file!,
  );
  sendCreated(res, { attachment }, "Attachment uploaded successfully");
});

export const remove = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  await attachmentService.deleteAttachment(req.params["attachmentId"]!, req.user!.sub);
  sendNoContent(res);
});
