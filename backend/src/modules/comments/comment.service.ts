import { parsePagination } from "@common/utils/pagination.util";
import { buildPaginationMeta } from "@common/utils/api-response.util";
import { ForbiddenError, NotFoundError } from "@common/errors";
import * as workspaceRepository from "@modules/workspaces/workspace.repository";
import * as notificationService from "@modules/notifications/notification.service";
import { enqueueMentionNotification } from "@jobs/enqueue";
import { parseMentions } from "@jobs/utils/mention.util";
import * as authRepository from "@modules/auth/auth.repository";
import * as taskRepository from "@modules/tasks/task.repository";
import { broadcastCommentCreated } from "@sockets/task.socket";
import * as commentRepository from "./comment.repository";
import type {
  CommentDto,
  CreateCommentDto,
  ListCommentsQuery,
  UpdateCommentDto,
} from "./comment.types";
import type { CommentWithUser } from "./comment.repository";

function toCommentDto(comment: CommentWithUser): CommentDto {
  return {
    id: comment.id,
    taskId: comment.taskId,
    userId: comment.userId,
    content: comment.content,
    isEdited: comment.isEdited,
    createdAt: comment.createdAt,
    updatedAt: comment.updatedAt,
    user: comment.user,
  };
}

async function assertTaskMember(taskId: string, userId: string): Promise<{
  workspaceId: string;
  projectId: string;
}> {
  const task = await commentRepository.findTaskContext(taskId);
  if (!task) throw new NotFoundError("Task not found");

  const membership = await workspaceRepository.findMembership(task.workspaceId, userId);
  if (!membership) throw new ForbiddenError("You are not a member of this workspace");

  return { workspaceId: task.workspaceId, projectId: task.projectId };
}

async function assertCommentAuthor(commentId: string, userId: string): Promise<{
  comment: CommentWithUser & {
    task: {
      id: string;
      projectId: string;
      project: { workspaceId: string };
    };
  };
}> {
  const comment = await commentRepository.findCommentById(commentId);
  if (!comment) throw new NotFoundError("Comment not found");

  const membership = await workspaceRepository.findMembership(
    comment.task.project.workspaceId,
    userId,
  );
  if (!membership) throw new ForbiddenError("You are not a member of this workspace");

  if (comment.userId !== userId) {
    throw new ForbiddenError("You can only modify your own comments");
  }

  return { comment };
}

export async function listComments(taskId: string, userId: string, query: ListCommentsQuery) {
  await assertTaskMember(taskId, userId);

  const { page, limit, skip } = parsePagination(query.page, query.limit);
  const { items, total } = await commentRepository.findCommentsByTask(taskId, skip, limit);

  return {
    items: items.map(toCommentDto),
    meta: buildPaginationMeta(total, page, limit),
  };
}

export async function createComment(
  taskId: string,
  userId: string,
  dto: CreateCommentDto,
): Promise<CommentDto> {
  const { workspaceId, projectId } = await assertTaskMember(taskId, userId);

  const comment = await commentRepository.createComment(taskId, userId, dto.content, {
    workspaceId,
    projectId,
  });

  const context = await taskRepository.findTaskNotificationContext(taskId);
  if (context) {
    const actor = await authRepository.findUserById(userId);
    const recipientIds = [
      context.createdById,
      ...(context.assigneeId ? [context.assigneeId] : []),
    ];

    await notificationService.notifyTaskCommented({
      recipientIds,
      actorId: userId,
      actorName: actor?.name ?? "Someone",
      taskId: context.taskId,
      taskTitle: context.taskTitle,
      workspaceId: context.workspaceId,
      projectId: context.projectId,
      commentId: comment.id,
    });

    const members = await workspaceRepository.listMembers(workspaceId);
    const mentionedIds = parseMentions(
      dto.content,
      members.map((m) => m.user),
    ).filter((id) => id !== userId);

    await Promise.all(
      mentionedIds.map((mentionedUserId) =>
        enqueueMentionNotification({
          userId: mentionedUserId,
          actorId: userId,
          actorName: actor?.name ?? "Someone",
          taskId: context.taskId,
          taskTitle: context.taskTitle,
          workspaceId: context.workspaceId,
          projectId: context.projectId,
          commentId: comment.id,
        }),
      ),
    );

    broadcastCommentCreated({
      workspaceId: context.workspaceId,
      projectId: context.projectId,
      taskId: context.taskId,
      commentId: comment.id,
      actorId: userId,
    });
  }

  return toCommentDto(comment);
}

export async function updateComment(
  commentId: string,
  userId: string,
  dto: UpdateCommentDto,
): Promise<CommentDto> {
  const { comment } = await assertCommentAuthor(commentId, userId);

  const updated = await commentRepository.updateComment(commentId, dto.content, {
    userId,
    workspaceId: comment.task.project.workspaceId,
    projectId: comment.task.projectId,
    taskId: comment.taskId,
  });

  return toCommentDto(updated);
}

export async function deleteComment(commentId: string, userId: string): Promise<void> {
  const { comment } = await assertCommentAuthor(commentId, userId);

  await commentRepository.softDeleteComment(commentId, {
    userId,
    workspaceId: comment.task.project.workspaceId,
    projectId: comment.task.projectId,
    taskId: comment.taskId,
  });
}
