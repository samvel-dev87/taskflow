import type { Request, Response } from "express";
import { asyncHandler } from "@common/utils/async-handler.util";
import { sendSuccess } from "@common/utils/api-response.util";
import * as userService from "./user.service";
import type { ChangePasswordDto, UpdateProfileDto } from "./user.types";

export const getMe = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const user = await userService.getMyProfile(req.user!.sub);
  sendSuccess(res, { user }, "Profile retrieved successfully");
});

export const updateMe = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const user = await userService.updateMyProfile(req.user!.sub, req.body as UpdateProfileDto);
  sendSuccess(res, { user }, "Profile updated successfully");
});

export const uploadAvatar = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const user = await userService.uploadMyAvatar(req.user!.sub, req.file as Express.Multer.File);
  sendSuccess(res, { user }, "Avatar updated successfully");
});

export const changePassword = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  await userService.changeMyPassword(req.user!.sub, req.body as ChangePasswordDto);
  sendSuccess(res, null, "Password changed successfully. Please sign in again.");
});

export const getPublicProfile = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const profile = await userService.getPublicProfile(req.user!.sub, req.params["userId"]!);
  sendSuccess(res, { profile }, "Profile retrieved successfully");
});

export const listWorkspaceProfiles = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const profiles = await userService.listWorkspaceProfiles(
    req.params["workspaceId"]!,
    req.user!.sub,
  );
  sendSuccess(res, { profiles }, "Workspace profiles retrieved successfully");
});
