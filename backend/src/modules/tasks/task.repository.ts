import type { Prisma, Role, TaskCategory, TaskPriority } from "@prisma/client";
import { prisma } from "@config/database";

const userSelect = {
  id: true,
  name: true,
  email: true,
  avatarUrl: true,
} as const;

const columnSelect = {
  id: true,
  projectId: true,
  name: true,
  color: true,
  position: true,
  isDone: true,
} as const;

export const taskInclude = {
  createdBy: { select: userSelect },
  column: { select: columnSelect },
  assignees: {
    include: { user: { select: userSelect } },
    orderBy: { assignedAt: "asc" as const },
  },
} satisfies Prisma.TaskInclude;

export type TaskWithRelations = Prisma.TaskGetPayload<{ include: typeof taskInclude }>;

export interface CreateTaskData {
  projectId: string;
  createdById: string;
  title: string;
  description?: string;
  columnId: string;
  priority?: TaskPriority;
  category?: TaskCategory;
  dueDate?: Date | null;
  position: number;
  assigneeIds?: string[];
  workspaceId: string;
}

export interface UpdateTaskData {
  title?: string;
  description?: string | null;
  columnId?: string;
  priority?: TaskPriority;
  category?: TaskCategory;
  dueDate?: Date | null;
  position?: number;
  isArchived?: boolean;
}

export interface ListTasksFilters {
  search?: string;
  columnId?: string;
  priority?: TaskPriority;
  category?: TaskCategory;
  assigneeId?: string;
  includeArchived?: boolean;
}

export async function findProjectContext(
  workspaceId: string,
  projectId: string,
): Promise<{ id: string; workspaceId: string } | null> {
  return prisma.project.findFirst({
    where: { id: projectId, workspaceId, deletedAt: null },
    select: { id: true, workspaceId: true },
  });
}

export async function getMaxPosition(projectId: string, columnId?: string): Promise<number> {
  const result = await prisma.task.aggregate({
    where: {
      projectId,
      deletedAt: null,
      ...(columnId ? { columnId } : {}),
    },
    _max: { position: true },
  });
  return result._max.position ?? 0;
}

export async function createTask(data: CreateTaskData): Promise<TaskWithRelations> {
  return prisma.$transaction(async (tx) => {
    const task = await tx.task.create({
      data: {
        projectId: data.projectId,
        createdById: data.createdById,
        title: data.title,
        description: data.description,
        columnId: data.columnId,
        priority: data.priority ?? "MEDIUM",
        category: data.category ?? "TASK",
        dueDate: data.dueDate,
        position: data.position,
        assignees: data.assigneeIds?.length
          ? { create: data.assigneeIds.map((userId) => ({ userId })) }
          : undefined,
      },
      include: taskInclude,
    });

    await tx.activityLog.create({
      data: {
        userId: data.createdById,
        workspaceId: data.workspaceId,
        projectId: data.projectId,
        taskId: task.id,
        action: "TASK_CREATED",
        entity: "task",
        entityId: task.id,
        metadata: { title: task.title, columnId: task.columnId },
      },
    });

    return task;
  });
}

export async function findTasksByProject(
  projectId: string,
  skip: number,
  limit: number,
  filters: ListTasksFilters,
): Promise<{ items: TaskWithRelations[]; total: number }> {
  const where: Prisma.TaskWhereInput = {
    projectId,
    deletedAt: null,
    ...(filters.includeArchived ? {} : { isArchived: false }),
    ...(filters.columnId ? { columnId: filters.columnId } : {}),
    ...(filters.priority ? { priority: filters.priority } : {}),
    ...(filters.category ? { category: filters.category } : {}),
    ...(filters.assigneeId
      ? { assignees: { some: { userId: filters.assigneeId } } }
      : {}),
    ...(filters.search
      ? {
          OR: [
            { title: { contains: filters.search, mode: "insensitive" } },
            { description: { contains: filters.search, mode: "insensitive" } },
          ],
        }
      : {}),
  };

  const [items, total] = await Promise.all([
    prisma.task.findMany({
      where,
      skip,
      take: limit,
      orderBy: [{ column: { position: "asc" } }, { position: "asc" }, { createdAt: "desc" }],
      include: taskInclude,
    }),
    prisma.task.count({ where }),
  ]);

  return { items, total };
}

export async function findTaskById(taskId: string): Promise<
  | (TaskWithRelations & { project: { id: string; workspaceId: string } })
  | null
> {
  return prisma.task.findFirst({
    where: { id: taskId, deletedAt: null },
    include: {
      ...taskInclude,
      project: { select: { id: true, workspaceId: true } },
    },
  });
}

export async function findTaskInProject(
  projectId: string,
  taskId: string,
): Promise<TaskWithRelations | null> {
  return prisma.task.findFirst({
    where: { id: taskId, projectId, deletedAt: null },
    include: taskInclude,
  });
}

export async function updateTask(
  taskId: string,
  data: UpdateTaskData,
  context: { userId: string; workspaceId: string; projectId: string },
): Promise<TaskWithRelations> {
  return prisma.$transaction(async (tx) => {
    const task = await tx.task.update({
      where: { id: taskId },
      data,
      include: taskInclude,
    });

    await tx.activityLog.create({
      data: {
        userId: context.userId,
        workspaceId: context.workspaceId,
        projectId: context.projectId,
        taskId,
        action: "TASK_UPDATED",
        entity: "task",
        entityId: taskId,
        metadata: data as Prisma.InputJsonValue,
      },
    });

    return task;
  });
}

export async function softDeleteTask(
  taskId: string,
  context: { userId: string; workspaceId: string; projectId: string },
): Promise<void> {
  await prisma.$transaction(async (tx) => {
    await tx.task.update({
      where: { id: taskId },
      data: { deletedAt: new Date() },
    });

    await tx.activityLog.create({
      data: {
        userId: context.userId,
        workspaceId: context.workspaceId,
        projectId: context.projectId,
        taskId,
        action: "TASK_DELETED",
        entity: "task",
        entityId: taskId,
      },
    });
  });
}

export async function addAssignee(
  taskId: string,
  userId: string,
  context: { actorId: string; workspaceId: string; projectId: string },
): Promise<TaskWithRelations> {
  return prisma.$transaction(async (tx) => {
    await tx.taskAssignee.create({
      data: { taskId, userId },
    });

    await tx.activityLog.create({
      data: {
        userId: context.actorId,
        workspaceId: context.workspaceId,
        projectId: context.projectId,
        taskId,
        action: "TASK_ASSIGNEE_ADDED",
        entity: "task_assignee",
        entityId: taskId,
        metadata: { userId },
      },
    });

    return tx.task.findUniqueOrThrow({
      where: { id: taskId },
      include: taskInclude,
    });
  });
}

export async function removeAssignee(
  taskId: string,
  userId: string,
  context: { actorId: string; workspaceId: string; projectId: string },
): Promise<TaskWithRelations> {
  return prisma.$transaction(async (tx) => {
    await tx.taskAssignee.delete({
      where: { taskId_userId: { taskId, userId } },
    });

    await tx.activityLog.create({
      data: {
        userId: context.actorId,
        workspaceId: context.workspaceId,
        projectId: context.projectId,
        taskId,
        action: "TASK_ASSIGNEE_REMOVED",
        entity: "task_assignee",
        entityId: taskId,
        metadata: { userId },
      },
    });

    return tx.task.findUniqueOrThrow({
      where: { id: taskId },
      include: taskInclude,
    });
  });
}

export async function isWorkspaceMember(workspaceId: string, userId: string): Promise<Role | null> {
  const member = await prisma.workspaceMember.findUnique({
    where: { workspaceId_userId: { workspaceId, userId } },
    select: { role: true },
  });
  return member?.role ?? null;
}

export async function findTaskNotificationContext(taskId: string): Promise<{
  taskId: string;
  taskTitle: string;
  createdById: string;
  projectId: string;
  workspaceId: string;
  assigneeIds: string[];
} | null> {
  const task = await prisma.task.findFirst({
    where: { id: taskId, deletedAt: null },
    select: {
      id: true,
      title: true,
      createdById: true,
      projectId: true,
      project: { select: { workspaceId: true } },
      assignees: { select: { userId: true } },
    },
  });

  if (!task) return null;

  return {
    taskId: task.id,
    taskTitle: task.title,
    createdById: task.createdById,
    projectId: task.projectId,
    workspaceId: task.project.workspaceId,
    assigneeIds: task.assignees.map((a) => a.userId),
  };
}

export async function findTasksDueSoon(): Promise<
  Array<{
    id: string;
    title: string;
    dueDate: Date | null;
    createdById: string;
    projectId: string;
    workspaceId: string;
    assigneeIds: string[];
  }>
> {
  const start = new Date();
  start.setHours(0, 0, 0, 0);

  const end = new Date(start);
  end.setDate(end.getDate() + 2);

  const tasks = await prisma.task.findMany({
    where: {
      deletedAt: null,
      isArchived: false,
      dueDate: { gte: start, lt: end },
      column: { isDone: false },
    },
    select: {
      id: true,
      title: true,
      dueDate: true,
      createdById: true,
      projectId: true,
      project: { select: { workspaceId: true } },
      assignees: { select: { userId: true } },
    },
  });

  return tasks.map((task) => ({
    id: task.id,
    title: task.title,
    dueDate: task.dueDate,
    createdById: task.createdById,
    projectId: task.projectId,
    workspaceId: task.project.workspaceId,
    assigneeIds: task.assignees.map((a) => a.userId),
  }));
}

export async function assigneeExists(taskId: string, userId: string): Promise<boolean> {
  const assignee = await prisma.taskAssignee.findUnique({
    where: { taskId_userId: { taskId, userId } },
  });
  return !!assignee;
}

export async function findTasksInColumn(
  projectId: string,
  columnId: string,
  excludeTaskId?: string,
): Promise<{ id: string; position: number }[]> {
  return prisma.task.findMany({
    where: {
      projectId,
      columnId,
      deletedAt: null,
      isArchived: false,
      ...(excludeTaskId ? { id: { not: excludeTaskId } } : {}),
    },
    orderBy: { position: "asc" },
    select: { id: true, position: true },
  });
}

export async function rebalanceColumn(
  columnId: string,
  orderedIds: string[],
  context: { userId: string; workspaceId: string; projectId: string; movedTaskId: string },
): Promise<TaskWithRelations> {
  return prisma.$transaction(async (tx) => {
    for (let i = 0; i < orderedIds.length; i++) {
      const id = orderedIds[i]!;
      await tx.task.update({
        where: { id },
        data: {
          position: (i + 1) * 1000,
          ...(id === context.movedTaskId ? { columnId } : {}),
        },
      });
    }

    await tx.activityLog.create({
      data: {
        userId: context.userId,
        workspaceId: context.workspaceId,
        projectId: context.projectId,
        taskId: context.movedTaskId,
        action: "TASK_MOVED",
        entity: "task",
        entityId: context.movedTaskId,
        metadata: { columnId, index: orderedIds.indexOf(context.movedTaskId) },
      },
    });

    return tx.task.findUniqueOrThrow({
      where: { id: context.movedTaskId },
      include: taskInclude,
    });
  });
}
