import type { Request, Response } from "express";
import * as workspaceService from "./workspace.service";
import type {
  AddMemberDto,
  CreateWorkspaceDto,
  ListWorkspacesQuery,
  UpdateMemberRoleDto,
  UpdateWorkspaceDto,
} from "./workspace.types";
import { sendSuccess, sendCreated, sendNoContent } from "@common/utils/api-response.util";
import { asyncHandler } from "@common/utils/async-handler.util";

export const create = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const workspace = await workspaceService.createWorkspace(req.user!.sub, req.body as CreateWorkspaceDto);
  sendCreated(res, { workspace }, "Workspace created successfully");
});

export const list = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const result = await workspaceService.listWorkspaces(
    req.user!.sub,
    req.query as ListWorkspacesQuery,
  );
  sendSuccess(res, result, "Workspaces retrieved successfully");
});

export const getById = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const workspace = await workspaceService.getWorkspace(req.params["id"]!, req.user!.sub);
  sendSuccess(res, { workspace }, "Workspace retrieved successfully");
});

export const update = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const workspace = await workspaceService.updateWorkspace(
    req.params["id"]!,
    req.user!.sub,
    req.body as UpdateWorkspaceDto,
  );
  sendSuccess(res, { workspace }, "Workspace updated successfully");
});

export const remove = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  await workspaceService.deleteWorkspace(req.params["id"]!, req.user!.sub);
  sendNoContent(res);
});

export const listMembers = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const members = await workspaceService.listMembers(req.params["id"]!, req.user!.sub);
  sendSuccess(res, { members }, "Members retrieved successfully");
});

export const addMember = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const member = await workspaceService.addMember(
    req.params["id"]!,
    req.user!.sub,
    req.body as AddMemberDto,
  );
  sendCreated(res, { member }, "Member added successfully");
});

export const updateMemberRole = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const member = await workspaceService.updateMemberRole(
    req.params["id"]!,
    req.params["userId"]!,
    req.user!.sub,
    req.body as UpdateMemberRoleDto,
  );
  sendSuccess(res, { member }, "Member role updated successfully");
});

export const removeMember = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  await workspaceService.removeMember(req.params["id"]!, req.params["userId"]!, req.user!.sub);
  sendNoContent(res);
});
