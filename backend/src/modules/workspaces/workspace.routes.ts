import { Router } from "express";
import { Role } from "@prisma/client";
import { authenticate } from "@modules/auth/auth.middleware";
import { validate } from "@common/middleware/validate.middleware";
import * as workspaceController from "./workspace.controller";
import {
  requireWorkspaceMember,
  requireWorkspaceRole,
} from "./workspace.middleware";
import projectRoutes from "@modules/projects/project.routes";
import {
  addMemberSchema,
  createWorkspaceSchema,
  listWorkspacesQuerySchema,
  memberUserIdParamSchema,
  updateMemberRoleSchema,
  updateWorkspaceSchema,
  workspaceIdParamSchema,
} from "./workspace.schema";
import {
  createInvitationSchema,
  workspaceInvitationParamSchema,
} from "@modules/invitations/invitation.schema";
import * as invitationController from "@modules/invitations/invitation.controller";

const router = Router();

router.use(authenticate);

router.post("/", validate(createWorkspaceSchema), workspaceController.create);
router.get("/", validate(listWorkspacesQuerySchema, "query"), workspaceController.list);

router.get(
  "/:id",
  validate(workspaceIdParamSchema, "params"),
  requireWorkspaceMember,
  workspaceController.getById,
);

router.use(
  "/:id/projects",
  validate(workspaceIdParamSchema, "params"),
  requireWorkspaceMember,
  projectRoutes,
);

router.patch(
  "/:id",
  validate(workspaceIdParamSchema, "params"),
  validate(updateWorkspaceSchema),
  requireWorkspaceMember,
  requireWorkspaceRole(Role.OWNER, Role.ADMIN),
  workspaceController.update,
);

router.delete(
  "/:id",
  validate(workspaceIdParamSchema, "params"),
  requireWorkspaceMember,
  requireWorkspaceRole(Role.OWNER),
  workspaceController.remove,
);

router.get(
  "/:id/members",
  validate(workspaceIdParamSchema, "params"),
  requireWorkspaceMember,
  workspaceController.listMembers,
);

router.post(
  "/:id/members",
  validate(workspaceIdParamSchema, "params"),
  validate(addMemberSchema),
  requireWorkspaceMember,
  requireWorkspaceRole(Role.OWNER, Role.ADMIN),
  workspaceController.addMember,
);

router.patch(
  "/:id/members/:userId",
  validate(memberUserIdParamSchema, "params"),
  validate(updateMemberRoleSchema),
  requireWorkspaceMember,
  requireWorkspaceRole(Role.OWNER, Role.ADMIN),
  workspaceController.updateMemberRole,
);

router.delete(
  "/:id/members/:userId",
  validate(memberUserIdParamSchema, "params"),
  requireWorkspaceMember,
  requireWorkspaceRole(Role.OWNER, Role.ADMIN),
  workspaceController.removeMember,
);

router.post(
  "/:id/invitations",
  validate(workspaceIdParamSchema, "params"),
  validate(createInvitationSchema),
  requireWorkspaceMember,
  requireWorkspaceRole(Role.OWNER, Role.ADMIN),
  invitationController.create,
);

router.get(
  "/:id/invitations",
  validate(workspaceIdParamSchema, "params"),
  requireWorkspaceMember,
  requireWorkspaceRole(Role.OWNER, Role.ADMIN),
  invitationController.list,
);

router.delete(
  "/:id/invitations/:invitationId",
  validate(workspaceInvitationParamSchema, "params"),
  requireWorkspaceMember,
  requireWorkspaceRole(Role.OWNER, Role.ADMIN),
  invitationController.cancel,
);

router.post(
  "/:id/invitations/:invitationId/resend",
  validate(workspaceInvitationParamSchema, "params"),
  requireWorkspaceMember,
  requireWorkspaceRole(Role.OWNER, Role.ADMIN),
  invitationController.resend,
);

export default router;
