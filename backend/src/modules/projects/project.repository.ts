import type { Project, Prisma } from "@prisma/client";
import { prisma } from "@config/database";
import { createDefaultColumnsForProject } from "@modules/board-columns/board-column.repository";

export interface CreateProjectData {
  workspaceId: string;
  name: string;
  keyPrefix: string;
  description?: string;
  color?: string;
  userId: string;
}

export interface UpdateProjectData {
  name?: string;
  keyPrefix?: string;
  description?: string | null;
  color?: string | null;
  isArchived?: boolean;
}

export async function createProject(data: CreateProjectData): Promise<Project & { _count: { tasks: number } }> {
  return prisma.$transaction(async (tx) => {
    const project = await tx.project.create({
      data: {
        workspaceId: data.workspaceId,
        name: data.name,
        keyPrefix: data.keyPrefix,
        description: data.description,
        color: data.color,
      },
      include: { _count: { select: { tasks: { where: { deletedAt: null } } } } },
    });

    await createDefaultColumnsForProject(tx, project.id);

    await tx.activityLog.create({
      data: {
        userId: data.userId,
        workspaceId: data.workspaceId,
        projectId: project.id,
        action: "PROJECT_CREATED",
        entity: "project",
        entityId: project.id,
        metadata: { name: project.name },
      },
    });

    return project;
  });
}

export async function findProjectsByWorkspace(
  workspaceId: string,
  skip: number,
  limit: number,
  search?: string,
  includeArchived?: boolean,
): Promise<{ items: Array<Project & { _count: { tasks: number } }>; total: number }> {
  const where: Prisma.ProjectWhereInput = {
    workspaceId,
    deletedAt: null,
    ...(includeArchived ? {} : { isArchived: false }),
    ...(search
      ? {
          OR: [
            { name: { contains: search, mode: "insensitive" } },
            { description: { contains: search, mode: "insensitive" } },
          ],
        }
      : {}),
  };

  const [items, total] = await Promise.all([
    prisma.project.findMany({
      where,
      skip,
      take: limit,
      orderBy: [{ isArchived: "asc" }, { createdAt: "desc" }],
      include: { _count: { select: { tasks: { where: { deletedAt: null } } } } },
    }),
    prisma.project.count({ where }),
  ]);

  return { items, total };
}

export async function findProjectKeyPrefixInWorkspace(
  workspaceId: string,
  keyPrefix: string,
  excludeProjectId?: string,
): Promise<{ id: string } | null> {
  return prisma.project.findFirst({
    where: {
      workspaceId,
      keyPrefix,
      deletedAt: null,
      ...(excludeProjectId ? { id: { not: excludeProjectId } } : {}),
    },
    select: { id: true },
  });
}

export async function findProjectById(
  workspaceId: string,
  projectId: string,
): Promise<(Project & { _count: { tasks: number } }) | null> {
  return prisma.project.findFirst({
    where: { id: projectId, workspaceId, deletedAt: null },
    include: { _count: { select: { tasks: { where: { deletedAt: null } } } } },
  });
}

export async function updateProject(
  workspaceId: string,
  projectId: string,
  data: UpdateProjectData,
  userId: string,
): Promise<Project & { _count: { tasks: number } }> {
  return prisma.$transaction(async (tx) => {
    const project = await tx.project.update({
      where: { id: projectId },
      data,
      include: { _count: { select: { tasks: { where: { deletedAt: null } } } } },
    });

    await tx.activityLog.create({
      data: {
        userId,
        workspaceId,
        projectId,
        action: "PROJECT_UPDATED",
        entity: "project",
        entityId: projectId,
        metadata: data as Prisma.InputJsonValue,
      },
    });

    return project;
  });
}

export async function softDeleteProject(
  workspaceId: string,
  projectId: string,
  userId: string,
): Promise<void> {
  await prisma.$transaction(async (tx) => {
    await tx.project.update({
      where: { id: projectId },
      data: { deletedAt: new Date() },
    });

    await tx.activityLog.create({
      data: {
        userId,
        workspaceId,
        projectId,
        action: "PROJECT_DELETED",
        entity: "project",
        entityId: projectId,
      },
    });
  });
}
