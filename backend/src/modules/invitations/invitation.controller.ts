import type { Request, Response } from "express";
import { asyncHandler } from "@common/utils/async-handler.util";
import { sendCreated, sendNoContent, sendSuccess } from "@common/utils/api-response.util";
import * as invitationService from "./invitation.service";
import type { AcceptInvitationDto, CreateInvitationDto } from "./invitation.types";

export const create = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const invitation = await invitationService.createInvitation(
    req.params["id"]!,
    req.user!.sub,
    req.body as CreateInvitationDto,
  );
  sendCreated(res, { invitation }, "Invitation sent successfully");
});

export const list = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const invitations = await invitationService.listInvitations(req.params["id"]!, req.user!.sub);
  sendSuccess(res, { invitations }, "Invitations retrieved successfully");
});

export const cancel = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  await invitationService.cancelInvitation(
    req.params["id"]!,
    req.params["invitationId"]!,
    req.user!.sub,
  );
  sendNoContent(res);
});

export const resend = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const invitation = await invitationService.resendInvitation(
    req.params["id"]!,
    req.params["invitationId"]!,
    req.user!.sub,
  );
  sendSuccess(res, { invitation }, "Invitation resent successfully");
});

export const preview = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const token = req.query["token"] as string;
  const invitation = await invitationService.getInvitationPreview(token);
  sendSuccess(res, { invitation }, "Invitation retrieved successfully");
});

export const accept = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const result = await invitationService.acceptInvitation(
    (req.body as AcceptInvitationDto).token,
    req.user!.sub,
  );
  sendSuccess(res, result, "Invitation accepted successfully");
});

export const acceptById = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const result = await invitationService.acceptInvitationById(
    req.params["invitationId"]!,
    req.user!.sub,
  );
  sendSuccess(res, result, "Invitation accepted successfully");
});

export const listMine = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const invitations = await invitationService.listMyInvitations(
    req.user!.sub,
    req.user!.email,
  );
  sendSuccess(res, { invitations }, "Your invitations retrieved successfully");
});

export const pendingByEmail = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const email = req.query["email"] as string;
  const invitations = await invitationService.getPendingByEmail(email);
  sendSuccess(res, { invitations }, "Pending invitations retrieved successfully");
});
