import type { Request, Response } from "express";
import { asyncHandler } from "@common/utils/async-handler.util";
import { sendCreated, sendNoContent, sendSuccess } from "@common/utils/api-response.util";
import * as commentService from "./comment.service";
import type { CreateCommentDto, ListCommentsQuery, UpdateCommentDto } from "./comment.types";

export const list = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const result = await commentService.listComments(
    req.params["taskId"]!,
    req.user!.sub,
    req.query as ListCommentsQuery,
  );
  sendSuccess(res, result, "Comments retrieved successfully");
});

export const create = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const comment = await commentService.createComment(
    req.params["taskId"]!,
    req.user!.sub,
    req.body as CreateCommentDto,
  );
  sendCreated(res, { comment }, "Comment created successfully");
});

export const update = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const comment = await commentService.updateComment(
    req.params["commentId"]!,
    req.user!.sub,
    req.body as UpdateCommentDto,
  );
  sendSuccess(res, { comment }, "Comment updated successfully");
});

export const remove = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  await commentService.deleteComment(req.params["commentId"]!, req.user!.sub);
  sendNoContent(res);
});
