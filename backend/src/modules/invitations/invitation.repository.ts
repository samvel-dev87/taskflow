import type { Role, WorkspaceInvitation } from "@prisma/client";
import { prisma } from "@config/database";

const inviterSelect = {
  id: true,
  name: true,
  email: true,
} as const;

export interface CreateInvitationData {
  workspaceId: string;
  email: string;
  role: Role;
  tokenHash: string;
  invitedById: string;
  expiresAt: Date;
}

export async function findPendingInvitation(
  workspaceId: string,
  email: string,
): Promise<WorkspaceInvitation | null> {
  return prisma.workspaceInvitation.findFirst({
    where: {
      workspaceId,
      email,
      acceptedAt: null,
      expiresAt: { gt: new Date() },
    },
  });
}

export async function createInvitation(
  data: CreateInvitationData,
): Promise<
  WorkspaceInvitation & {
    invitedBy: { id: string; name: string; email: string };
    workspace: { id: string; name: string; slug: string };
  }
> {
  return prisma.workspaceInvitation.create({
    data: {
      workspaceId: data.workspaceId,
      email: data.email,
      role: data.role,
      token: data.tokenHash,
      invitedById: data.invitedById,
      expiresAt: data.expiresAt,
    },
    include: {
      invitedBy: { select: inviterSelect },
      workspace: { select: { id: true, name: true, slug: true } },
    },
  });
}

export async function updateInvitationToken(
  id: string,
  tokenHash: string,
  expiresAt: Date,
): Promise<
  WorkspaceInvitation & {
    invitedBy: { id: string; name: string; email: string };
    workspace: { id: string; name: string; slug: string };
  }
> {
  return prisma.workspaceInvitation.update({
    where: { id },
    data: { token: tokenHash, expiresAt },
    include: {
      invitedBy: { select: inviterSelect },
      workspace: { select: { id: true, name: true, slug: true } },
    },
  });
}

export async function listPendingInvitations(workspaceId: string): Promise<
  Array<
    WorkspaceInvitation & {
      invitedBy: { id: string; name: string; email: string };
    }
  >
> {
  return prisma.workspaceInvitation.findMany({
    where: {
      workspaceId,
      acceptedAt: null,
      expiresAt: { gt: new Date() },
    },
    orderBy: { createdAt: "desc" },
    include: { invitedBy: { select: inviterSelect } },
  });
}

export async function findInvitationById(
  workspaceId: string,
  invitationId: string,
): Promise<WorkspaceInvitation | null> {
  return prisma.workspaceInvitation.findFirst({
    where: { id: invitationId, workspaceId, acceptedAt: null },
  });
}

export async function findInvitationByIdWithWorkspace(invitationId: string): Promise<
  | (WorkspaceInvitation & {
      invitedBy: { name: string };
      workspace: { id: string; name: string; slug: string; deletedAt: Date | null };
    })
  | null
> {
  return prisma.workspaceInvitation.findUnique({
    where: { id: invitationId },
    include: {
      invitedBy: { select: { name: true } },
      workspace: { select: { id: true, name: true, slug: true, deletedAt: true } },
    },
  });
}

export async function findPendingInvitationsByEmail(email: string): Promise<
  Array<
    WorkspaceInvitation & {
      invitedBy: { name: string };
      workspace: { id: string; name: string; slug: string; deletedAt: Date | null };
    }
  >
> {
  return prisma.workspaceInvitation.findMany({
    where: {
      email: email.toLowerCase(),
      acceptedAt: null,
      expiresAt: { gt: new Date() },
      workspace: { deletedAt: null, isActive: true },
    },
    orderBy: { createdAt: "desc" },
    include: {
      invitedBy: { select: { name: true } },
      workspace: { select: { id: true, name: true, slug: true, deletedAt: true } },
    },
  });
}

export async function deleteInvitation(id: string): Promise<void> {
  await prisma.workspaceInvitation.delete({ where: { id } });
}

export async function findInvitationByTokenHash(tokenHash: string): Promise<
  | (WorkspaceInvitation & {
      invitedBy: { name: string };
      workspace: { id: string; name: string; slug: string; deletedAt: Date | null };
    })
  | null
> {
  return prisma.workspaceInvitation.findUnique({
    where: { token: tokenHash },
    include: {
      invitedBy: { select: { name: true } },
      workspace: { select: { id: true, name: true, slug: true, deletedAt: true } },
    },
  });
}

export async function acceptInvitationTransaction(
  invitationId: string,
  workspaceId: string,
  userId: string,
  role: Role,
  actorId: string,
): Promise<void> {
  await prisma.$transaction(async (tx) => {
    await tx.workspaceInvitation.update({
      where: { id: invitationId },
      data: { acceptedAt: new Date() },
    });

    const existing = await tx.workspaceMember.findUnique({
      where: { workspaceId_userId: { workspaceId, userId } },
    });

    if (!existing) {
      await tx.workspaceMember.create({
        data: { workspaceId, userId, role },
      });
    }

    await tx.activityLog.create({
      data: {
        userId: actorId,
        workspaceId,
        action: "INVITATION_ACCEPTED",
        entity: "workspace_member",
        entityId: userId,
        metadata: { userId, role, invitationId },
      },
    });
  });
}

export async function markInvitationAccepted(invitationId: string): Promise<void> {
  await prisma.workspaceInvitation.update({
    where: { id: invitationId },
    data: { acceptedAt: new Date() },
  });
}

export async function logInvitationSent(
  workspaceId: string,
  actorId: string,
  metadata: Record<string, unknown>,
): Promise<void> {
  await prisma.activityLog.create({
    data: {
      userId: actorId,
      workspaceId,
      action: "INVITATION_SENT",
      entity: "workspace_invitation",
      entityId: workspaceId,
      metadata: metadata as never,
    },
  });
}
