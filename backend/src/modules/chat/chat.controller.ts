import type { Request, Response } from "express";
import { asyncHandler } from "@common/utils/async-handler.util";
import { sendCreated, sendSuccess } from "@common/utils/api-response.util";
import * as chatService from "./chat.service";
import type { ListMessagesQuery } from "./chat.types";

export const listConversations = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const conversations = await chatService.listConversations(req.user!.sub);
  sendSuccess(res, { conversations }, "Conversations retrieved successfully");
});

export const unreadTotal = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const count = await chatService.getUnreadTotal(req.user!.sub);
  sendSuccess(res, { count }, "Unread count retrieved successfully");
});

export const createConversation = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const conversation = await chatService.createConversation(req.user!.sub, req.body);
  sendCreated(res, { conversation }, "Conversation created successfully");
});

export const getConversation = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const conversation = await chatService.getConversation(req.user!.sub, req.params["id"]!);
  sendSuccess(res, { conversation }, "Conversation retrieved successfully");
});

export const listMessages = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const result = await chatService.listMessages(
    req.user!.sub,
    req.params["id"]!,
    req.query as ListMessagesQuery,
  );
  sendSuccess(res, result, "Messages retrieved successfully");
});

export const sendMessage = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const message = await chatService.sendMessage(req.user!.sub, req.params["id"]!, req.body);
  sendCreated(res, { message }, "Message sent successfully");
});

export const editMessage = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const message = await chatService.editMessage(req.user!.sub, req.params["id"]!, req.body);
  sendSuccess(res, { message }, "Message updated successfully");
});

export const deleteMessage = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const message = await chatService.deleteMessage(req.user!.sub, req.params["id"]!);
  sendSuccess(res, { message }, "Message deleted successfully");
});

export const markRead = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  await chatService.markRead(req.user!.sub, req.params["id"]!, req.body);
  sendSuccess(res, null, "Conversation marked as read");
});

export const rtcConfig = asyncHandler(async (_req: Request, res: Response): Promise<void> => {
  sendSuccess(res, chatService.getRtcConfig(), "RTC config retrieved successfully");
});
