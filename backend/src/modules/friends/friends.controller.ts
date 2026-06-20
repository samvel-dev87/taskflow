import type { Request, Response } from "express";
import { asyncHandler } from "@common/utils/async-handler.util";
import { sendCreated, sendSuccess } from "@common/utils/api-response.util";
import * as friendsService from "./friends.service";

export const listFriends = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const friends = await friendsService.listFriends(req.user!.sub);
  sendSuccess(res, { friends }, "Friends retrieved successfully");
});

export const listRequests = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const requests = await friendsService.listFriendRequests(req.user!.sub);
  sendSuccess(res, requests, "Friend requests retrieved successfully");
});

export const sendRequest = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const request = await friendsService.sendFriendRequest(req.user!.sub, req.body);
  sendCreated(res, { request }, "Friend request sent successfully");
});

export const respondRequest = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const result = await friendsService.respondToFriendRequest(req.user!.sub, req.params["id"]!, req.body);
  sendSuccess(res, result, "Friend request updated successfully");
});

export const removeFriend = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  await friendsService.removeFriend(req.user!.sub, req.params["userId"]!);
  sendSuccess(res, null, "Friend removed successfully");
});

export const listSuggestions = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const suggestions = await friendsService.listFriendSuggestions(req.user!.sub);
  sendSuccess(res, { suggestions }, "Friend suggestions retrieved successfully");
});
