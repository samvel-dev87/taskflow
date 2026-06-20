import type { Prisma } from "@prisma/client";
import { prisma } from "@config/database";

const userSelect = {
  id: true,
  name: true,
  email: true,
  avatarUrl: true,
} as const;

export const commentInclude = {
  user: { select: userSelect },
} satisfies Prisma.CommentInclude;

export type CommentWithUser = Prisma.CommentGetPayload<{ include: typeof commentInclude }>;

export async function findTaskContext(
  taskId: string,
): Promise<{ id: string; projectId: string; workspaceId: string } | null> {
  const task = await prisma.task.findFirst({
    where: { id: taskId, deletedAt: null },
    select: {
      id: true,
      projectId: true,
      project: { select: { workspaceId: true } },
    },
  });

  if (!task) return null;

  return {
    id: task.id,
    projectId: task.projectId,
    workspaceId: task.project.workspaceId,
  };
}

export async function findCommentsByTask(
  taskId: string,
  skip: number,
  limit: number,
): Promise<{ items: CommentWithUser[]; total: number }> {
  const where: Prisma.CommentWhereInput = {
    taskId,
    deletedAt: null,
  };

  const [items, total] = await Promise.all([
    prisma.comment.findMany({
      where,
      skip,
      take: limit,
      orderBy: { createdAt: "asc" },
      include: commentInclude,
    }),
    prisma.comment.count({ where }),
  ]);

  return { items, total };
}

export async function findCommentById(commentId: string): Promise<
  | (CommentWithUser & {
      task: {
        id: string;
        projectId: string;
        project: { workspaceId: string };
      };
    })
  | null
> {
  return prisma.comment.findFirst({
    where: { id: commentId, deletedAt: null },
    include: {
      ...commentInclude,
      task: {
        select: {
          id: true,
          projectId: true,
          project: { select: { workspaceId: true } },
        },
      },
    },
  });
}

export async function createComment(
  taskId: string,
  userId: string,
  content: string,
  context: { workspaceId: string; projectId: string },
): Promise<CommentWithUser> {
  return prisma.$transaction(async (tx) => {
    const comment = await tx.comment.create({
      data: { taskId, userId, content },
      include: commentInclude,
    });

    await tx.activityLog.create({
      data: {
        userId,
        workspaceId: context.workspaceId,
        projectId: context.projectId,
        taskId,
        action: "COMMENT_CREATED",
        entity: "comment",
        entityId: comment.id,
      },
    });

    return comment;
  });
}

export async function updateComment(
  commentId: string,
  content: string,
  context: { userId: string; workspaceId: string; projectId: string; taskId: string },
): Promise<CommentWithUser> {
  return prisma.$transaction(async (tx) => {
    const comment = await tx.comment.update({
      where: { id: commentId },
      data: { content, isEdited: true },
      include: commentInclude,
    });

    await tx.activityLog.create({
      data: {
        userId: context.userId,
        workspaceId: context.workspaceId,
        projectId: context.projectId,
        taskId: context.taskId,
        action: "COMMENT_UPDATED",
        entity: "comment",
        entityId: commentId,
      },
    });

    return comment;
  });
}

export async function softDeleteComment(
  commentId: string,
  context: { userId: string; workspaceId: string; projectId: string; taskId: string },
): Promise<void> {
  await prisma.$transaction(async (tx) => {
    await tx.comment.update({
      where: { id: commentId },
      data: { deletedAt: new Date() },
    });

    await tx.activityLog.create({
      data: {
        userId: context.userId,
        workspaceId: context.workspaceId,
        projectId: context.projectId,
        taskId: context.taskId,
        action: "COMMENT_DELETED",
        entity: "comment",
        entityId: commentId,
      },
    });
  });
}
