import type { Role } from "@prisma/client";
import { parsePagination } from "@common/utils/pagination.util";
import { buildPaginationMeta } from "@common/utils/api-response.util";
import {
  BadRequestError,
  ConflictError,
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
  AddAssigneeDto,
  CreateTaskDto,
  ListTasksQuery,
  TaskDto,
  UpdateTaskDto,
  MoveTaskDto,
  UpdateTaskColumnDto,
  UpdateTaskPositionDto,
} from "./task.types";
import type { TaskWithRelations } from "./task.repository";

const WRITE_ROLES: Role[] = ["OWNER", "ADMIN", "MEMBER"];

function toTaskDto(task: TaskWithRelations): TaskDto {
  return {
    id: task.id,
    projectId: task.projectId,
    createdById: task.createdById,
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
    assignees: task.assignees.map((a) => ({
      id: a.id,
      userId: a.userId,
      assignedAt: a.assignedAt,
      user: a.user,
    })),
  };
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
  task: TaskWithRelations & { project: { id: string; workspaceId: string } };
  role: Role;
}> {
  const task = await taskRepository.findTaskById(taskId);
  if (!task) throw new NotFoundError("Task not found");

  const membership = await workspaceRepository.findMembership(task.project.workspaceId, userId);
  if (!membership) throw new ForbiddenError("You are not a member of this workspace");

  return { task, role: membership.role };
}

async function validateAssignees(
  workspaceId: string,
  assigneeIds: string[] | undefined,
): Promise<void> {
  if (!assigneeIds?.length) return;

  for (const assigneeId of assigneeIds) {
    const member = await workspaceRepository.findMembership(workspaceId, assigneeId);
    if (!member) {
      throw new BadRequestError("All assignees must be members of the workspace");
    }
  }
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

export async function createTask(
  workspaceId: string,
  projectId: string,
  userId: string,
  dto: CreateTaskDto,
): Promise<TaskDto> {
  const role = await assertProjectAccess(workspaceId, projectId, userId);
  assertCanWrite(role);

  await validateAssignees(workspaceId, dto.assigneeIds);

  const columnId = await resolveColumnId(projectId, dto.columnId);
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
    assigneeIds: dto.assigneeIds,
    workspaceId,
  });

  const actor = await authRepository.findUserById(userId);
  const actorName = actor?.name ?? "Someone";

  if (dto.assigneeIds?.length) {
    await Promise.all(
      dto.assigneeIds.map((assigneeId) =>
        notificationService.notifyTaskAssigned({
          assigneeId,
          actorId: userId,
          actorName,
          taskId: task.id,
          taskTitle: task.title,
          workspaceId,
          projectId,
        }),
      ),
    );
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
  });

  return {
    items: items.map(toTaskDto),
    meta: buildPaginationMeta(total, page, limit),
  };
}

export async function getTask(taskId: string, userId: string): Promise<TaskDto> {
  const { task } = await assertTaskAccess(taskId, userId);
  return toTaskDto(task);
}

export async function updateTask(
  taskId: string,
  userId: string,
  dto: UpdateTaskDto,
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
      title: dto.title,
      description: dto.description,
      columnId,
      priority: dto.priority,
      category: dto.category,
      dueDate: parseDueDate(dto.dueDate),
      isArchived: dto.isArchived,
    },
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
    recipientIds: [...context.assigneeIds, context.createdById],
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

  const columnTasks = await taskRepository.findTasksInColumn(
    task.projectId,
    columnId,
    taskId,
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

export async function addAssignee(
  taskId: string,
  userId: string,
  dto: AddAssigneeDto,
): Promise<TaskDto> {
  const { task, role } = await assertTaskAccess(taskId, userId);
  assertCanWrite(role);

  const member = await workspaceRepository.findMembership(task.project.workspaceId, dto.userId);
  if (!member) throw new BadRequestError("Assignee must be a workspace member");

  const exists = await taskRepository.assigneeExists(taskId, dto.userId);
  if (exists) throw new ConflictError("User is already assigned to this task");

  const updated = await taskRepository.addAssignee(taskId, dto.userId, {
    actorId: userId,
    workspaceId: task.project.workspaceId,
    projectId: task.projectId,
  });

  const actor = await authRepository.findUserById(userId);
  await notificationService.notifyTaskAssigned({
    assigneeId: dto.userId,
    actorId: userId,
    actorName: actor?.name ?? "Someone",
    taskId: task.id,
    taskTitle: task.title,
    workspaceId: task.project.workspaceId,
    projectId: task.projectId,
  });

  broadcastTaskUpdated({
    workspaceId: task.project.workspaceId,
    projectId: task.projectId,
    taskId,
    actorId: userId,
  });

  return toTaskDto(updated);
}

export async function removeAssignee(
  taskId: string,
  actorId: string,
  targetUserId: string,
): Promise<TaskDto> {
  const { task, role } = await assertTaskAccess(taskId, actorId);
  assertCanWrite(role);

  const exists = await taskRepository.assigneeExists(taskId, targetUserId);
  if (!exists) throw new NotFoundError("Assignee not found on this task");

  const updated = await taskRepository.removeAssignee(taskId, targetUserId, {
    actorId,
    workspaceId: task.project.workspaceId,
    projectId: task.projectId,
  });

  broadcastTaskUpdated({
    workspaceId: task.project.workspaceId,
    projectId: task.projectId,
    taskId,
    actorId,
  });

  return toTaskDto(updated);
}
