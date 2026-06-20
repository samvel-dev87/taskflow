import type { Prisma } from "@prisma/client";
import { prisma } from "@config/database";

const userSelect = {
  id: true,
  name: true,
  email: true,
  avatarUrl: true,
} as const;

export const attachmentInclude = {
  uploadedBy: { select: userSelect },
} satisfies Prisma.AttachmentInclude;

export type AttachmentWithUser = Prisma.AttachmentGetPayload<{ include: typeof attachmentInclude }>;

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

export async function findAttachmentsByTask(
  taskId: string,
  skip: number,
  limit: number,
): Promise<{ items: AttachmentWithUser[]; total: number }> {
  const where: Prisma.AttachmentWhereInput = { taskId };

  const [items, total] = await Promise.all([
    prisma.attachment.findMany({
      where,
      skip,
      take: limit,
      orderBy: { createdAt: "desc" },
      include: attachmentInclude,
    }),
    prisma.attachment.count({ where }),
  ]);

  return { items, total };
}

export async function findAttachmentById(attachmentId: string): Promise<
  | (AttachmentWithUser & {
      task: {
        id: string;
        projectId: string;
        project: { workspaceId: string };
      };
    })
  | null
> {
  return prisma.attachment.findUnique({
    where: { id: attachmentId },
    include: {
      ...attachmentInclude,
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

export async function createAttachment(
  data: {
    taskId: string;
    uploadedById: string;
    fileName: string;
    fileUrl: string;
    fileSize: number;
    mimeType: string;
    publicId: string | null;
  },
  context: { workspaceId: string; projectId: string },
): Promise<AttachmentWithUser> {
  return prisma.$transaction(async (tx) => {
    const attachment = await tx.attachment.create({
      data,
      include: attachmentInclude,
    });

    await tx.activityLog.create({
      data: {
        userId: data.uploadedById,
        workspaceId: context.workspaceId,
        projectId: context.projectId,
        taskId: data.taskId,
        action: "ATTACHMENT_CREATED",
        entity: "attachment",
        entityId: attachment.id,
        metadata: { fileName: data.fileName },
      },
    });

    return attachment;
  });
}

export async function deleteAttachment(
  attachmentId: string,
  context: { userId: string; workspaceId: string; projectId: string; taskId: string },
): Promise<void> {
  await prisma.$transaction(async (tx) => {
    await tx.attachment.delete({ where: { id: attachmentId } });

    await tx.activityLog.create({
      data: {
        userId: context.userId,
        workspaceId: context.workspaceId,
        projectId: context.projectId,
        taskId: context.taskId,
        action: "ATTACHMENT_DELETED",
        entity: "attachment",
        entityId: attachmentId,
      },
    });
  });
}
