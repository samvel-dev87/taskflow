import type { Request, Response, NextFunction } from "express";
import type { Role } from "@prisma/client";
import { ForbiddenError, NotFoundError } from "@common/errors";
import * as workspaceService from "./workspace.service";

export async function requireWorkspaceMember(
  req: Request,
  _res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const workspaceId = req.params["id"];
    const userId = req.user?.sub;

    if (!workspaceId || !userId) {
      next(new ForbiddenError("Workspace access denied"));
      return;
    }

    const membership = await workspaceService.getMembership(workspaceId, userId);
    if (!membership) {
      next(new ForbiddenError("You are not a member of this workspace"));
      return;
    }

    req.workspaceMember = membership;
    next();
  } catch (err) {
    next(err);
  }
}

export function requireWorkspaceRole(...roles: Role[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.workspaceMember) {
      next(new ForbiddenError("Workspace membership required"));
      return;
    }

    if (!roles.includes(req.workspaceMember.role)) {
      next(new ForbiddenError("You do not have permission to perform this action"));
      return;
    }

    next();
  };
}

export async function assertWorkspaceExists(
  req: Request,
  _res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const workspaceId = req.params["id"];
    if (!workspaceId) {
      next(new NotFoundError("Workspace not found"));
      return;
    }

    const userId = req.user!.sub;
    await workspaceService.getWorkspace(workspaceId, userId);
    next();
  } catch (err) {
    next(err);
  }
}
