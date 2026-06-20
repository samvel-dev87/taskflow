import type { Role } from "@prisma/client";
import { generateSecureToken, hashToken } from "@common/utils/hash.util";
import { enqueueWorkspaceInviteEmail } from "@jobs/enqueue";
import { WORKSPACE_INVITE_EXPIRES_IN_MS } from "@common/constants";
import {
  BadRequestError,
  ConflictError,
  ForbiddenError,
  NotFoundError,
} from "@common/errors";
import * as workspaceRepository from "@modules/workspaces/workspace.repository";
import * as notificationService from "@modules/notifications/notification.service";
import * as invitationRepository from "./invitation.repository";
import type {
  AcceptInvitationResultDto,
  CreateInvitationDto,
  InvitationPreviewDto,
  MyInvitationDto,
  PendingInvitationHintDto,
  WorkspaceInvitationDto,
} from "./invitation.types";

const ADMIN_ROLES: Role[] = ["OWNER", "ADMIN"];
const ASSIGNABLE_ROLES: Role[] = ["ADMIN", "MEMBER", "VIEWER"];

function assertRole(memberRole: Role, allowed: Role[]): void {
  if (!allowed.includes(memberRole)) {
    throw new ForbiddenError("You do not have permission to perform this action");
  }
}

function toInvitationDto(
  invitation: {
    id: string;
    email: string;
    role: Role;
    expiresAt: Date;
    createdAt: Date;
    invitedBy: { id: string; name: string; email: string };
  },
): WorkspaceInvitationDto {
  return {
    id: invitation.id,
    email: invitation.email,
    role: invitation.role,
    expiresAt: invitation.expiresAt,
    createdAt: invitation.createdAt,
    invitedBy: invitation.invitedBy,
  };
}

function getInvitationExpiry(): Date {
  return new Date(Date.now() + WORKSPACE_INVITE_EXPIRES_IN_MS);
}

async function sendInvitationEmail(
  invitation: {
    email: string;
    role: Role;
    invitedBy: { name: string };
    workspace: { name: string };
  },
  rawToken: string,
): Promise<void> {
  await enqueueWorkspaceInviteEmail({
    to: invitation.email,
    inviterName: invitation.invitedBy.name,
    workspaceName: invitation.workspace.name,
    role: invitation.role,
    token: rawToken,
  });
}

export async function createInvitation(
  workspaceId: string,
  actorId: string,
  dto: CreateInvitationDto,
): Promise<WorkspaceInvitationDto> {
  const membership = await workspaceRepository.findMembership(workspaceId, actorId);
  if (!membership) throw new ForbiddenError("You are not a member of this workspace");
  assertRole(membership.role, ADMIN_ROLES);

  const role = dto.role ?? "MEMBER";
  if (role === "OWNER") {
    throw new BadRequestError("Cannot invite someone as OWNER");
  }
  if (!ASSIGNABLE_ROLES.includes(role)) {
    throw new BadRequestError("Invalid role for invitation");
  }

  const workspace = await workspaceRepository.findWorkspaceById(workspaceId);
  if (!workspace) throw new NotFoundError("Workspace not found");

  const email = dto.email.toLowerCase();
  const existingUser = await workspaceRepository.findUserByEmail(email);
  if (existingUser) {
    const existingMembership = await workspaceRepository.findMembership(workspaceId, existingUser.id);
    if (existingMembership) {
      throw new ConflictError("User is already a member of this workspace");
    }
  }

  const pending = await invitationRepository.findPendingInvitation(workspaceId, email);
  const rawToken = generateSecureToken();
  const tokenHash = hashToken(rawToken);
  const expiresAt = getInvitationExpiry();

  let invitation;
  if (pending) {
    invitation = await invitationRepository.updateInvitationToken(pending.id, tokenHash, expiresAt);
  } else {
    invitation = await invitationRepository.createInvitation({
      workspaceId,
      email,
      role,
      tokenHash,
      invitedById: actorId,
      expiresAt,
    });
  }

  await sendInvitationEmail(invitation, rawToken);
  await invitationRepository.logInvitationSent(workspaceId, actorId, { email, role });

  if (existingUser) {
    await notificationService.notifyWorkspaceInvite({
      userId: existingUser.id,
      workspaceId,
      workspaceName: workspace.name,
      invitationId: invitation.id,
      inviterName: invitation.invitedBy.name,
      role,
    });
  }

  return toInvitationDto(invitation);
}

export async function listInvitations(
  workspaceId: string,
  actorId: string,
): Promise<WorkspaceInvitationDto[]> {
  const membership = await workspaceRepository.findMembership(workspaceId, actorId);
  if (!membership) throw new ForbiddenError("You are not a member of this workspace");
  assertRole(membership.role, ADMIN_ROLES);

  const invitations = await invitationRepository.listPendingInvitations(workspaceId);
  return invitations.map(toInvitationDto);
}

export async function cancelInvitation(
  workspaceId: string,
  invitationId: string,
  actorId: string,
): Promise<void> {
  const membership = await workspaceRepository.findMembership(workspaceId, actorId);
  if (!membership) throw new ForbiddenError("You are not a member of this workspace");
  assertRole(membership.role, ADMIN_ROLES);

  const invitation = await invitationRepository.findInvitationById(workspaceId, invitationId);
  if (!invitation) throw new NotFoundError("Invitation not found");

  await invitationRepository.deleteInvitation(invitationId);
}

export async function resendInvitation(
  workspaceId: string,
  invitationId: string,
  actorId: string,
): Promise<WorkspaceInvitationDto> {
  const membership = await workspaceRepository.findMembership(workspaceId, actorId);
  if (!membership) throw new ForbiddenError("You are not a member of this workspace");
  assertRole(membership.role, ADMIN_ROLES);

  const existing = await invitationRepository.findInvitationById(workspaceId, invitationId);
  if (!existing) throw new NotFoundError("Invitation not found");

  const rawToken = generateSecureToken();
  const tokenHash = hashToken(rawToken);
  const expiresAt = getInvitationExpiry();

  const invitation = await invitationRepository.updateInvitationToken(
    invitationId,
    tokenHash,
    expiresAt,
  );

  await sendInvitationEmail(invitation, rawToken);

  return toInvitationDto(invitation);
}

export async function getInvitationPreview(rawToken: string): Promise<InvitationPreviewDto> {
  const invitation = await invitationRepository.findInvitationByTokenHash(hashToken(rawToken));
  if (!invitation || invitation.workspace.deletedAt) {
    throw new NotFoundError("Invitation not found");
  }

  return toInvitationPreviewDto(invitation);
}

function toInvitationPreviewDto(invitation: {
  email: string;
  role: Role;
  workspace: { id: string; name: string; slug: string };
  invitedBy: { name: string };
  expiresAt: Date;
  acceptedAt: Date | null;
}): InvitationPreviewDto {
  return {
    email: invitation.email,
    role: invitation.role,
    workspace: invitation.workspace,
    invitedBy: invitation.invitedBy,
    expiresAt: invitation.expiresAt,
    isExpired: invitation.expiresAt < new Date(),
    isAccepted: invitation.acceptedAt !== null,
  };
}

function toMyInvitationDto(invitation: {
  id: string;
  role: Role;
  expiresAt: Date;
  createdAt: Date;
  workspace: { id: string; name: string; slug: string };
  invitedBy: { name: string };
}): MyInvitationDto {
  return {
    id: invitation.id,
    role: invitation.role,
    expiresAt: invitation.expiresAt,
    createdAt: invitation.createdAt,
    workspace: invitation.workspace,
    invitedBy: invitation.invitedBy,
  };
}

async function processAcceptInvitation(
  invitation: {
    id: string;
    email: string;
    role: Role;
    workspaceId: string;
    invitedById: string;
    expiresAt: Date;
    acceptedAt: Date | null;
    workspace: { id: string; name: string; slug: string; deletedAt: Date | null };
  },
  userId: string,
): Promise<AcceptInvitationResultDto> {
  if (invitation.workspace.deletedAt) {
    throw new NotFoundError("Invitation not found or has expired");
  }

  if (invitation.acceptedAt) {
    const membership = await workspaceRepository.findMembership(invitation.workspaceId, userId);
    if (membership) {
      return {
        workspace: {
          id: invitation.workspace.id,
          name: invitation.workspace.name,
          slug: invitation.workspace.slug,
        },
        role: membership.role,
      };
    }
    throw new BadRequestError("This invitation has already been accepted");
  }

  if (invitation.expiresAt < new Date()) {
    throw new BadRequestError("This invitation has expired");
  }

  const user = await workspaceRepository.findUserByEmail(invitation.email);
  if (!user || user.id !== userId) {
    throw new ForbiddenError("This invitation was sent to a different email address");
  }

  const existingMembership = await workspaceRepository.findMembership(
    invitation.workspaceId,
    userId,
  );
  if (existingMembership) {
    if (!invitation.acceptedAt) {
      await invitationRepository.markInvitationAccepted(invitation.id);
      await notificationService.notifyInvitationAccepted({
        inviterId: invitation.invitedById,
        memberName: user.name,
        workspaceId: invitation.workspaceId,
        workspaceName: invitation.workspace.name,
        invitationId: invitation.id,
      });
      await notificationService.markInviteAcceptedForUser(userId, invitation.id);
    }
    return {
      workspace: {
        id: invitation.workspace.id,
        name: invitation.workspace.name,
        slug: invitation.workspace.slug,
      },
      role: existingMembership.role,
    };
  }

  await invitationRepository.acceptInvitationTransaction(
    invitation.id,
    invitation.workspaceId,
    userId,
    invitation.role,
    userId,
  );

  await notificationService.notifyInvitationAccepted({
    inviterId: invitation.invitedById,
    memberName: user.name,
    workspaceId: invitation.workspaceId,
    workspaceName: invitation.workspace.name,
    invitationId: invitation.id,
  });
  await notificationService.markInviteAcceptedForUser(userId, invitation.id);

  return {
    workspace: {
      id: invitation.workspace.id,
      name: invitation.workspace.name,
      slug: invitation.workspace.slug,
    },
    role: invitation.role,
  };
}

export async function listMyInvitations(userId: string, email: string): Promise<MyInvitationDto[]> {
  const invitations = await invitationRepository.findPendingInvitationsByEmail(email);

  const results: MyInvitationDto[] = [];
  for (const invitation of invitations) {
    const membership = await workspaceRepository.findMembership(invitation.workspaceId, userId);
    if (!membership) {
      results.push(toMyInvitationDto(invitation));
    }
  }

  return results;
}

export async function getPendingByEmail(email: string): Promise<PendingInvitationHintDto[]> {
  const invitations = await invitationRepository.findPendingInvitationsByEmail(email);
  return invitations.map((invitation) => ({
    id: invitation.id,
    role: invitation.role,
    workspaceName: invitation.workspace.name,
    invitedByName: invitation.invitedBy.name,
  }));
}

export async function acceptInvitation(
  rawToken: string,
  userId: string,
): Promise<AcceptInvitationResultDto> {
  const invitation = await invitationRepository.findInvitationByTokenHash(hashToken(rawToken));
  if (!invitation || invitation.workspace.deletedAt) {
    throw new NotFoundError("Invitation not found or has expired");
  }

  return processAcceptInvitation(invitation, userId);
}

export async function acceptInvitationById(
  invitationId: string,
  userId: string,
): Promise<AcceptInvitationResultDto> {
  const invitation = await invitationRepository.findInvitationByIdWithWorkspace(invitationId);
  if (!invitation || invitation.workspace.deletedAt) {
    throw new NotFoundError("Invitation not found or has expired");
  }

  return processAcceptInvitation(invitation, userId);
}
