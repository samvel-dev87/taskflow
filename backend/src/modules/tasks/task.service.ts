import type { Role } from "@prisma/client";
import { parsePagination } from "@common/utils/pagination.util";
import { buildPaginationMeta } from "@common/utils/api-response.util";
import {
  BadRequestError,
  ForbiddenError,
  NotFoundError,
} from "@common/errors";
import * as workspaceRepository from "@modules/workspaces/workspace.repository";
import * as notificationService from "@modules/notifications/notification.service";
import * as authRepository from "@modules/auth/auth.repository";
import * as boardColumnRepository from "@modules/board-columns/board-column.repository";
import {
  broadcastTaskCreated,
  broadcastTaskDeleted,
  broadcastTaskMoved,
  broadcastTaskUpdated,
} from "@sockets/task.socket";
import * as taskRepository from "./task.repository";
import type {
  CreateTaskDto,
  ListTasksQuery,
  SubtaskDto,
  TaskDto,
  UpdateTaskDto,
  MoveTaskDto,
  UpdateTaskColumnDto,
  UpdateTaskPositionDto,
} from "./task.types";
import type {
  TaskDetailWithRelations,
  TaskWithRelations,
} from "./task.repository";
import { formatTicketKey } from "@common/utils/ticket-key.util";

const WRITE_ROLES: Role[] = ["OWNER", "ADMIN", "MEMBER"];

function toSubtaskDto(
  subtask: TaskDetailWithRelations["subtasks"][number],
  keyPrefix: string,
): SubtaskDto {
  return {
    id: subtask.id,
    ticketNumber: subtask.ticketNumber,
    ticketKey: formatTicketKey(keyPrefix, subtask.ticketNumber),
    title: subtask.title,
    columnId: subtask.columnId,
    column: subtask.column,
    priority: subtask.priority,
    category: subtask.category,
    dueDate: subtask.dueDate,
    isArchived: subtask.isArchived,
    assigneeId: subtask.assigneeId,
    assignee: subtask.assignee,
  };
}

function toTaskDto(task: TaskWithRelations | TaskDetailWithRelations, includeSubtasks = false): TaskDto {
  const keyPrefix = task.project.keyPrefix;
  const dto: TaskDto = {
    id: task.id,
    projectId: task.projectId,
    ticketNumber: task.ticketNumber,
    ticketKey: formatTicketKey(keyPrefix, task.ticketNumber),
    createdById: task.createdById,
    parentTaskId: task.parentTaskId,
    parentTask: task.parentTask,
    title: task.title,
    description: task.description,
    columnId: task.columnId,
    column: task.column,
    priority: task.priority,
    category: task.category,
    dueDate: task.dueDate,
    position: task.position,
    isArchived: task.isArchived,
    createdAt: task.createdAt,
    updatedAt: task.updatedAt,
    createdBy: task.createdBy,
    assigneeId: task.assigneeId,
    assignee: task.assignee,
    subtaskCount: task._count.subtasks,
  };

  if (includeSubtasks && "subtasks" in task) {
    dto.subtasks = task.subtasks.map((subtask) => toSubtaskDto(subtask, keyPrefix));
  }

  return dto;
}

function assertCanWrite(role: Role): void {
  if (!WRITE_ROLES.includes(role)) {
    throw new ForbiddenError("You do not have permission to modify tasks");
  }
}

async function assertProjectAccess(
  workspaceId: string,
  projectId: string,
  userId: string,
): Promise<Role> {
  const project = await taskRepository.findProjectContext(workspaceId, projectId);
  if (!project) throw new NotFoundError("Project not found");

  const membership = await workspaceRepository.findMembership(workspaceId, userId);
  if (!membership) throw new ForbiddenError("You are not a member of this workspace");

  return membership.role;
}

async function assertTaskAccess(taskId: string, userId: string): Promise<{
  task: TaskDetailWithRelations & { project: { id: string; workspaceId: string } };
  role: Role;
}> {
  const task = await taskRepository.findTaskById(taskId);
  if (!task) throw new NotFoundError("Task not found");

  const membership = await workspaceRepository.findMembership(task.project.workspaceId, userId);
  if (!membership) throw new ForbiddenError("You are not a member of this workspace");

  return { task, role: membership.role };
}

async function validateAssignee(
  workspaceId: string,
  assigneeId: string | null | undefined,
): Promise<void> {
  if (!assigneeId) return;

  const member = await workspaceRepository.findMembership(workspaceId, assigneeId);
  if (!member) {
    throw new BadRequestError("Assignee must be a member of the workspace");
  }
}

async function validateParentTask(
  projectId: string,
  parentTaskId: string | undefined,
  taskId?: string,
): Promise<{ columnId: string } | null> {
  if (!parentTaskId) return null;

  const parent = await taskRepository.findParentTask(projectId, parentTaskId);
  if (!parent) throw new BadRequestError("Parent task not found in this project");

  if (taskId && (await taskRepository.wouldCreateParentCycle(taskId, parentTaskId))) {
    throw new BadRequestError("Invalid parent task — would create a cycle");
  }

  return { columnId: parent.columnId };
}

async function resolveColumnId(projectId: string, columnId?: string): Promise<string> {
  if (columnId) {
    const column = await boardColumnRepository.findColumnById(projectId, columnId);
    if (!column) throw new BadRequestError("Invalid board column for this project");
    return column.id;
  }

  const firstColumn = await boardColumnRepository.findFirstColumn(projectId);
  if (!firstColumn) throw new BadRequestError("Project board has no columns configured");
  return firstColumn.id;
}

function parseDueDate(value?: string | null): Date | null | undefined {
  if (value === undefined) return undefined;
  if (value === null) return null;
  return new Date(value);
}

function taskRecipientIds(context: {
  createdById: string;
  assigneeId: string | null;
}): string[] {
  const ids = [context.createdById];
  if (context.assigneeId) ids.push(context.assigneeId);
  return ids;
}

export async function createTask(
  workspaceId: string,
  projectId: string,
  userId: string,
  dto: CreateTaskDto,
): Promise<TaskDto> {
  const role = await assertProjectAccess(workspaceId, projectId, userId);
  assertCanWrite(role);

  await validateAssignee(workspaceId, dto.assigneeId);
  const parent = await validateParentTask(projectId, dto.parentTaskId);

  const columnId = await resolveColumnId(projectId, dto.columnId ?? parent?.columnId);
  const maxPosition = await taskRepository.getMaxPosition(projectId, columnId);

  const task = await taskRepository.createTask({
    projectId,
    createdById: userId,
    title: dto.title,
    description: dto.description,
    columnId,
    priority: dto.priority,
    category: dto.category,
    dueDate: parseDueDate(dto.dueDate) ?? null,
    position: maxPosition + 1000,
    assigneeId: dto.assigneeId,
    parentTaskId: dto.parentTaskId,
    workspaceId,
  });

  const actor = await authRepository.findUserById(userId);
  const actorName = actor?.name ?? "Someone";

  if (dto.assigneeId && dto.assigneeId !== userId) {
    await notificationService.notifyTaskAssigned({
      assigneeId: dto.assigneeId,
      actorId: userId,
      actorName,
      taskId: task.id,
      taskTitle: task.title,
      workspaceId,
      projectId,
    });
  }

  broadcastTaskCreated({
    workspaceId,
    projectId,
    taskId: task.id,
    actorId: userId,
  });

  return toTaskDto(task);
}

export async function listTasks(
  workspaceId: string,
  projectId: string,
  userId: string,
  query: ListTasksQuery,
) {
  await assertProjectAccess(workspaceId, projectId, userId);

  const { page, limit, skip } = parsePagination(query.page, query.limit);
  const { items, total } = await taskRepository.findTasksByProject(projectId, skip, limit, {
    search: query.search,
    columnId: query.columnId,
    priority: query.priority,
    category: query.category,
    assigneeId: query.assigneeId,
    includeArchived: query.includeArchived,
    rootOnly: query.rootOnly,
  });

  return {
    items: items.map((task) => toTaskDto(task)),
    meta: buildPaginationMeta(total, page, limit),
  };
}

export async function getTask(taskId: string, userId: string): Promise<TaskDto> {
  const { task } = await assertTaskAccess(taskId, userId);
  return toTaskDto(task, true);
}

export async function updateTask(
  taskId: string,
  userId: string,
  dto: UpdateTaskDto,
): Promise<TaskDto> {
  const { task, role } = await assertTaskAccess(taskId, userId);
  assertCanWrite(role);

  await validateAssignee(task.project.workspaceId, dto.assigneeId ?? undefined);

  if (dto.parentTaskId) {
    await validateParentTask(task.projectId, dto.parentTaskId, taskId);
  } else if (dto.parentTaskId === null && task.subtasks.length > 0) {
    throw new BadRequestError("Cannot remove parent while task has subtasks");
  }

  let columnId: string | undefined;
  if (dto.columnId) {
    columnId = await resolveColumnId(task.projectId, dto.columnId);
  }

  const previousAssigneeId = task.assigneeId;

  const updated = await taskRepository.updateTask(
    taskId,
    {
      title: dto.title,
      description: dto.description,
      columnId,
      priority: dto.priority,
      category: dto.category,
      dueDate: parseDueDate(dto.dueDate),
      isArchived: dto.isArchived,
      assigneeId: dto.assigneeId,
      parentTaskId: dto.parentTaskId,
    },
    {
      userId,
      workspaceId: task.project.workspaceId,
      projectId: task.projectId,
    },
  );

  if (dto.assigneeId && dto.assigneeId !== previousAssigneeId && dto.assigneeId !== userId) {
    const actor = await authRepository.findUserById(userId);
    await notificationService.notifyTaskAssigned({
      assigneeId: dto.assigneeId,
      actorId: userId,
      actorName: actor?.name ?? "Someone",
      taskId: task.id,
      taskTitle: task.title,
      workspaceId: task.project.workspaceId,
      projectId: task.projectId,
    });
  }

  broadcastTaskUpdated({
    workspaceId: task.project.workspaceId,
    projectId: task.projectId,
    taskId,
    actorId: userId,
  });

  return toTaskDto(updated);
}

export async function deleteTask(taskId: string, userId: string): Promise<void> {
  const { task, role } = await assertTaskAccess(taskId, userId);
  assertCanWrite(role);

  await taskRepository.softDeleteTask(taskId, {
    userId,
    workspaceId: task.project.workspaceId,
    projectId: task.projectId,
  });

  broadcastTaskDeleted({
    workspaceId: task.project.workspaceId,
    projectId: task.projectId,
    taskId,
    actorId: userId,
  });
}

export async function updateTaskColumn(
  taskId: string,
  userId: string,
  dto: UpdateTaskColumnDto,
): Promise<TaskDto> {
  const { task, role } = await assertTaskAccess(taskId, userId);
  assertCanWrite(role);

  const columnId = await resolveColumnId(task.projectId, dto.columnId);
  const maxPosition = await taskRepository.getMaxPosition(task.projectId, columnId);

  const updated = await taskRepository.updateTask(
    taskId,
    { columnId, position: maxPosition + 1000 },
    {
      userId,
      workspaceId: task.project.workspaceId,
      projectId: task.projectId,
    },
  );

  broadcastTaskUpdated({
    workspaceId: task.project.workspaceId,
    projectId: task.projectId,
    taskId,
    actorId: userId,
  });

  await notifyTaskColumnChange(taskId, userId, task.columnId, columnId, task.projectId);

  return toTaskDto(updated);
}

/** @deprecated use updateTaskColumn */
export const updateTaskStatus = updateTaskColumn;

export async function updateTaskPosition(
  taskId: string,
  userId: string,
  dto: UpdateTaskPositionDto,
): Promise<TaskDto> {
  const { task, role } = await assertTaskAccess(taskId, userId);
  assertCanWrite(role);

  let columnId: string | undefined;
  if (dto.columnId) {
    columnId = await resolveColumnId(task.projectId, dto.columnId);
  }

  const updated = await taskRepository.updateTask(
    taskId,
    {
      position: dto.position,
      ...(columnId ? { columnId } : {}),
    },
    {
      userId,
      workspaceId: task.project.workspaceId,
      projectId: task.projectId,
    },
  );

  broadcastTaskMoved({
    workspaceId: task.project.workspaceId,
    projectId: task.projectId,
    taskId,
    actorId: userId,
  });

  return toTaskDto(updated);
}

const MIN_POSITION_GAP = 1;

async function notifyTaskColumnChange(
  taskId: string,
  actorId: string,
  previousColumnId: string,
  newColumnId: string,
  projectId: string,
): Promise<void> {
  if (previousColumnId === newColumnId) return;

  const context = await taskRepository.findTaskNotificationContext(taskId);
  if (!context) return;

  const [actor, column] = await Promise.all([
    authRepository.findUserById(actorId),
    boardColumnRepository.findColumnById(projectId, newColumnId),
  ]);

  await notificationService.notifyTaskMoved({
    recipientIds: taskRecipientIds(context),
    actorId,
    actorName: actor?.name ?? "Someone",
    taskId: context.taskId,
    taskTitle: context.taskTitle,
    workspaceId: context.workspaceId,
    projectId: context.projectId,
    columnName: column?.name ?? "another column",
  });
}

export async function moveTask(
  taskId: string,
  userId: string,
  dto: MoveTaskDto,
): Promise<TaskDto> {
  const { task, role } = await assertTaskAccess(taskId, userId);
  assertCanWrite(role);

  const columnId = await resolveColumnId(task.projectId, dto.columnId);
  const rootOnly = task.parentTaskId === null;

  const columnTasks = await taskRepository.findTasksInColumn(
    task.projectId,
    columnId,
    taskId,
    rootOnly,
  );

  const index = Math.min(Math.max(0, dto.index), columnTasks.length);
  const orderedIds = columnTasks.map((t) => t.id);
  orderedIds.splice(index, 0, taskId);

  const context = {
    userId,
    workspaceId: task.project.workspaceId,
    projectId: task.projectId,
    movedTaskId: taskId,
  };

  const previousColumnId = task.columnId;
  let updated: Awaited<ReturnType<typeof taskRepository.updateTask>>;

  if (columnTasks.length === 0) {
    updated = await taskRepository.updateTask(taskId, { columnId, position: 1000 }, context);
  } else {
    let needsRebalance = false;

    if (index === 0) {
      needsRebalance = columnTasks[0]!.position <= MIN_POSITION_GAP;
    } else if (index < columnTasks.length) {
      const prev = columnTasks[index - 1]!;
      const next = columnTasks[index]!;
      needsRebalance = next.position - prev.position < MIN_POSITION_GAP;
    }

    if (needsRebalance) {
      updated = await taskRepository.rebalanceColumn(columnId, orderedIds, context);
    } else {
      let newPosition: number;
      if (index === 0) {
        newPosition = columnTasks[0]!.position / 2;
      } else if (index >= columnTasks.length) {
        newPosition = columnTasks[columnTasks.length - 1]!.position + 1000;
      } else {
        const prev = columnTasks[index - 1]!;
        const next = columnTasks[index]!;
        newPosition = (prev.position + next.position) / 2;
      }

      updated = await taskRepository.updateTask(
        taskId,
        { columnId, position: newPosition },
        context,
      );
    }
  }

  broadcastTaskMoved({
    workspaceId: task.project.workspaceId,
    projectId: task.projectId,
    taskId,
    actorId: userId,
  });

  await notifyTaskColumnChange(taskId, userId, previousColumnId, updated.columnId, task.projectId);

  return toTaskDto(updated);
}
