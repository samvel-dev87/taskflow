import type { Role } from "@prisma/client";
import { parsePagination } from "@common/utils/pagination.util";
import { buildPaginationMeta } from "@common/utils/api-response.util";
import { BadRequestError, ForbiddenError, NotFoundError } from "@common/errors";
import { deleteFromCloudinary, uploadToCloudinary } from "@config/cloudinary";
import * as workspaceRepository from "@modules/workspaces/workspace.repository";
import * as attachmentRepository from "./attachment.repository";
import type { AttachmentDto, ListAttachmentsQuery } from "./attachment.types";
import type { AttachmentWithUser } from "./attachment.repository";

const WRITE_ROLES: Role[] = ["OWNER", "ADMIN", "MEMBER"];

function toAttachmentDto(attachment: AttachmentWithUser): AttachmentDto {
  return {
    id: attachment.id,
    taskId: attachment.taskId,
    uploadedById: attachment.uploadedById,
    fileName: attachment.fileName,
    fileUrl: attachment.fileUrl,
    fileSize: attachment.fileSize,
    mimeType: attachment.mimeType,
    publicId: attachment.publicId,
    createdAt: attachment.createdAt,
    uploadedBy: attachment.uploadedBy,
  };
}

async function assertTaskAccess(
  taskId: string,
  userId: string,
): Promise<{ workspaceId: string; projectId: string; role: Role }> {
  const task = await attachmentRepository.findTaskContext(taskId);
  if (!task) throw new NotFoundError("Task not found");

  const membership = await workspaceRepository.findMembership(task.workspaceId, userId);
  if (!membership) throw new ForbiddenError("You are not a member of this workspace");

  return { workspaceId: task.workspaceId, projectId: task.projectId, role: membership.role };
}

function assertCanWrite(role: Role): void {
  if (!WRITE_ROLES.includes(role)) {
    throw new ForbiddenError("You do not have permission to modify attachments");
  }
}

export async function listAttachments(
  taskId: string,
  userId: string,
  query: ListAttachmentsQuery,
) {
  await assertTaskAccess(taskId, userId);

  const { page, limit, skip } = parsePagination(query.page, query.limit);
  const { items, total } = await attachmentRepository.findAttachmentsByTask(taskId, skip, limit);

  return {
    items: items.map(toAttachmentDto),
    meta: buildPaginationMeta(total, page, limit),
  };
}

export async function uploadAttachment(
  taskId: string,
  userId: string,
  file: Express.Multer.File,
): Promise<AttachmentDto> {
  const { workspaceId, projectId, role } = await assertTaskAccess(taskId, userId);
  assertCanWrite(role);

  if (!file) {
    throw new BadRequestError("No file uploaded");
  }

  const uploadResult = await uploadToCloudinary(file.buffer, file.originalname);

  const attachment = await attachmentRepository.createAttachment(
    {
      taskId,
      uploadedById: userId,
      fileName: file.originalname,
      fileUrl: uploadResult.fileUrl,
      fileSize: file.size,
      mimeType: file.mimetype,
      publicId: uploadResult.publicId,
    },
    { workspaceId, projectId },
  );

  return toAttachmentDto(attachment);
}

export async function deleteAttachment(attachmentId: string, userId: string): Promise<void> {
  const attachment = await attachmentRepository.findAttachmentById(attachmentId);
  if (!attachment) throw new NotFoundError("Attachment not found");

  const membership = await workspaceRepository.findMembership(
    attachment.task.project.workspaceId,
    userId,
  );
  if (!membership) throw new ForbiddenError("You are not a member of this workspace");

  if (attachment.uploadedById !== userId) {
    throw new ForbiddenError("You can only delete your own attachments");
  }

  if (attachment.publicId) {
    await deleteFromCloudinary(attachment.publicId);
  }

  await attachmentRepository.deleteAttachment(attachmentId, {
    userId,
    workspaceId: attachment.task.project.workspaceId,
    projectId: attachment.task.projectId,
    taskId: attachment.taskId,
  });
}
