import type { Role, Workspace, WorkspaceMember, Prisma } from "@prisma/client";
import { prisma } from "@config/database";

const memberUserSelect = {
  id: true,
  name: true,
  email: true,
  avatarUrl: true,
} as const;

export interface CreateWorkspaceData {
  name: string;
  slug: string;
  description?: string;
  ownerId: string;
}

export interface UpdateWorkspaceData {
  name?: string;
  description?: string | null;
  logoUrl?: string | null;
}

export async function slugExists(slug: string, excludeId?: string): Promise<boolean> {
  const existing = await prisma.workspace.findFirst({
    where: {
      slug,
      deletedAt: null,
      ...(excludeId ? { id: { not: excludeId } } : {}),
    },
    select: { id: true },
  });
  return !!existing;
}

export async function createWorkspaceWithOwner(
  data: CreateWorkspaceData,
): Promise<Workspace & { members: WorkspaceMember[] }> {
  return prisma.$transaction(async (tx) => {
    const workspace = await tx.workspace.create({
      data: {
        name: data.name,
        slug: data.slug,
        description: data.description,
        ownerId: data.ownerId,
        members: {
          create: {
            userId: data.ownerId,
            role: "OWNER",
          },
        },
      },
      include: { members: true },
    });

    await tx.activityLog.create({
      data: {
        userId: data.ownerId,
        workspaceId: workspace.id,
        action: "WORKSPACE_CREATED",
        entity: "workspace",
        entityId: workspace.id,
        metadata: { name: workspace.name, slug: workspace.slug },
      },
    });

    return workspace;
  });
}

export async function findWorkspacesByUserId(
  userId: string,
  skip: number,
  limit: number,
  search?: string,
): Promise<{ items: Array<Workspace & { members: WorkspaceMember[]; _count: { members: number } }>; total: number }> {
  const where: Prisma.WorkspaceWhereInput = {
    deletedAt: null,
    isActive: true,
    members: { some: { userId } },
    ...(search
      ? {
          OR: [
            { name: { contains: search, mode: "insensitive" } },
            { slug: { contains: search, mode: "insensitive" } },
          ],
        }
      : {}),
  };

  const [items, total] = await Promise.all([
    prisma.workspace.findMany({
      where,
      skip,
      take: limit,
      orderBy: { createdAt: "desc" },
      include: {
        members: { where: { userId }, take: 1 },
        _count: { select: { members: true } },
      },
    }),
    prisma.workspace.count({ where }),
  ]);

  return { items, total };
}

export async function findWorkspaceById(id: string): Promise<Workspace | null> {
  return prisma.workspace.findFirst({
    where: { id, deletedAt: null },
  });
}

export async function findMembership(
  workspaceId: string,
  userId: string,
): Promise<WorkspaceMember | null> {
  return prisma.workspaceMember.findUnique({
    where: { workspaceId_userId: { workspaceId, userId } },
  });
}

export async function updateWorkspace(id: string, data: UpdateWorkspaceData): Promise<Workspace> {
  return prisma.workspace.update({ where: { id }, data });
}

export async function softDeleteWorkspace(id: string, userId: string): Promise<Workspace> {
  return prisma.$transaction(async (tx) => {
    const workspace = await tx.workspace.update({
      where: { id },
      data: { deletedAt: new Date(), isActive: false },
    });

    await tx.activityLog.create({
      data: {
        userId,
        workspaceId: id,
        action: "WORKSPACE_DELETED",
        entity: "workspace",
        entityId: id,
      },
    });

    return workspace;
  });
}

export async function listMembers(workspaceId: string): Promise<
  Array<
    WorkspaceMember & {
      user: { id: string; name: string; email: string; avatarUrl: string | null };
    }
  >
> {
  return prisma.workspaceMember.findMany({
    where: { workspaceId },
    orderBy: [{ role: "asc" }, { joinedAt: "asc" }],
    include: { user: { select: memberUserSelect } },
  });
}

export async function findUserByEmail(email: string): Promise<{ id: string; email: string; name: string } | null> {
  return prisma.user.findFirst({
    where: { email, deletedAt: null, isActive: true },
    select: { id: true, email: true, name: true },
  });
}

export async function addMember(
  workspaceId: string,
  userId: string,
  role: Role,
  actorId: string,
): Promise<WorkspaceMember & { user: { id: string; name: string; email: string; avatarUrl: string | null } }> {
  return prisma.$transaction(async (tx) => {
    const member = await tx.workspaceMember.create({
      data: { workspaceId, userId, role },
      include: { user: { select: memberUserSelect } },
    });

    await tx.activityLog.create({
      data: {
        userId: actorId,
        workspaceId,
        action: "MEMBER_ADDED",
        entity: "workspace_member",
        entityId: member.id,
        metadata: { userId, role },
      },
    });

    return member;
  });
}

export async function updateMemberRole(
  workspaceId: string,
  userId: string,
  role: Role,
  actorId: string,
): Promise<WorkspaceMember & { user: { id: string; name: string; email: string; avatarUrl: string | null } }> {
  return prisma.$transaction(async (tx) => {
    const member = await tx.workspaceMember.update({
      where: { workspaceId_userId: { workspaceId, userId } },
      data: { role },
      include: { user: { select: memberUserSelect } },
    });

    await tx.activityLog.create({
      data: {
        userId: actorId,
        workspaceId,
        action: "MEMBER_ROLE_UPDATED",
        entity: "workspace_member",
        entityId: member.id,
        metadata: { userId, role },
      },
    });

    return member;
  });
}

export async function removeMember(
  workspaceId: string,
  userId: string,
  actorId: string,
): Promise<void> {
  await prisma.$transaction(async (tx) => {
    const member = await tx.workspaceMember.delete({
      where: { workspaceId_userId: { workspaceId, userId } },
    });

    await tx.activityLog.create({
      data: {
        userId: actorId,
        workspaceId,
        action: "MEMBER_REMOVED",
        entity: "workspace_member",
        entityId: member.id,
        metadata: { userId },
      },
    });
  });
}

export async function countOwners(workspaceId: string): Promise<number> {
  return prisma.workspaceMember.count({
    where: { workspaceId, role: "OWNER" },
  });
}

export async function logWorkspaceUpdated(
  workspaceId: string,
  userId: string,
  metadata: Record<string, unknown>,
): Promise<void> {
  await prisma.activityLog.create({
    data: {
      userId,
      workspaceId,
      action: "WORKSPACE_UPDATED",
      entity: "workspace",
      entityId: workspaceId,
      metadata: metadata as Prisma.InputJsonValue,
    },
  });
}
