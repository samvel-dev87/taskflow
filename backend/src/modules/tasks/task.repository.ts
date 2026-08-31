import type { Prisma, Role, TaskCategory, TaskPriority } from "@prisma/client";
import { prisma } from "@config/database";
import { parseTicketKeySearch } from "@common/utils/ticket-key.util";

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
  project: { select: { keyPrefix: true } },
  createdBy: { select: userSelect },
  column: { select: columnSelect },
  assignee: { select: userSelect },
  parentTask: { select: { id: true, title: true } },
  _count: { select: { subtasks: true } },
} satisfies Prisma.TaskInclude;

export const taskDetailInclude = {
  project: { select: { keyPrefix: true } },
  createdBy: { select: userSelect },
  column: { select: columnSelect },
  assignee: { select: userSelect },
  parentTask: { select: { id: true, title: true } },
  subtasks: {
    where: { deletedAt: null },
    orderBy: { position: "asc" as const },
    include: {
      column: { select: columnSelect },
      assignee: { select: userSelect },
    },
  },
  _count: { select: { subtasks: true } },
} satisfies Prisma.TaskInclude;

export type TaskWithRelations = Prisma.TaskGetPayload<{ include: typeof taskInclude }>;
export type TaskDetailWithRelations = Prisma.TaskGetPayload<{ include: typeof taskDetailInclude }>;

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
  assigneeId?: string;
  parentTaskId?: string;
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
  assigneeId?: string | null;
  parentTaskId?: string | null;
}

export interface ListTasksFilters {
  search?: string;
  columnId?: string;
  priority?: TaskPriority;
  category?: TaskCategory;
  assigneeId?: string;
  includeArchived?: boolean;
  rootOnly?: boolean;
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
    const updatedProject = await tx.project.update({
      where: { id: data.projectId },
      data: { nextTicketNumber: { increment: 1 } },
      select: { nextTicketNumber: true },
    });
    const ticketNumber = updatedProject.nextTicketNumber - 1;

    const task = await tx.task.create({
      data: {
        projectId: data.projectId,
        ticketNumber,
        createdById: data.createdById,
        title: data.title,
        description: data.description,
        columnId: data.columnId,
        priority: data.priority ?? "MEDIUM",
        category: data.category ?? "TASK",
        dueDate: data.dueDate,
        position: data.position,
        assigneeId: data.assigneeId,
        parentTaskId: data.parentTaskId,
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
        metadata: {
          title: task.title,
          columnId: task.columnId,
          parentTaskId: task.parentTaskId,
        },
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
  const ticketSearch = filters.search ? parseTicketKeySearch(filters.search) : null;

  const where: Prisma.TaskWhereInput = {
    projectId,
    deletedAt: null,
    ...(filters.includeArchived ? {} : { isArchived: false }),
    ...(filters.rootOnly !== false ? { parentTaskId: null } : {}),
    ...(filters.columnId ? { columnId: filters.columnId } : {}),
    ...(filters.priority ? { priority: filters.priority } : {}),
    ...(filters.category ? { category: filters.category } : {}),
    ...(filters.assigneeId ? { assigneeId: filters.assigneeId } : {}),
    ...(filters.search
      ? {
          OR: [
            { title: { contains: filters.search, mode: "insensitive" } },
            { description: { contains: filters.search, mode: "insensitive" } },
            ...(ticketSearch ? [{ ticketNumber: ticketSearch.ticketNumber }] : []),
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
  | (TaskDetailWithRelations & { project: { id: string; workspaceId: string } })
  | null
> {
  return prisma.task.findFirst({
    where: { id: taskId, deletedAt: null },
    include: {
      ...taskDetailInclude,
      project: { select: { id: true, workspaceId: true, keyPrefix: true } },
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

export async function findParentTask(
  projectId: string,
  parentTaskId: string,
): Promise<{ id: string; columnId: string; parentTaskId: string | null } | null> {
  return prisma.task.findFirst({
    where: { id: parentTaskId, projectId, deletedAt: null },
    select: { id: true, columnId: true, parentTaskId: true },
  });
}

export async function wouldCreateParentCycle(
  taskId: string,
  newParentTaskId: string,
): Promise<boolean> {
  let currentId: string | null = newParentTaskId;

  while (currentId) {
    if (currentId === taskId) return true;
    const ancestor: { parentTaskId: string | null } | null = await prisma.task.findUnique({
      where: { id: currentId },
      select: { parentTaskId: true },
    });
    currentId = ancestor?.parentTaskId ?? null;
  }

  return false;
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
  assigneeId: string | null;
} | null> {
  const task = await prisma.task.findFirst({
    where: { id: taskId, deletedAt: null },
    select: {
      id: true,
      title: true,
      createdById: true,
      projectId: true,
      assigneeId: true,
      project: { select: { workspaceId: true } },
    },
  });

  if (!task) return null;

  return {
    taskId: task.id,
    taskTitle: task.title,
    createdById: task.createdById,
    projectId: task.projectId,
    workspaceId: task.project.workspaceId,
    assigneeId: task.assigneeId,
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
    assigneeId: string | null;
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
      assigneeId: true,
      projectId: true,
      project: { select: { workspaceId: true } },
    },
  });

  return tasks.map((task) => ({
    id: task.id,
    title: task.title,
    dueDate: task.dueDate,
    createdById: task.createdById,
    projectId: task.projectId,
    workspaceId: task.project.workspaceId,
    assigneeId: task.assigneeId,
  }));
}

export async function findTasksInColumn(
  projectId: string,
  columnId: string,
  excludeTaskId?: string,
  rootOnly = true,
): Promise<{ id: string; position: number }[]> {
  return prisma.task.findMany({
    where: {
      projectId,
      columnId,
      deletedAt: null,
      isArchived: false,
      ...(rootOnly ? { parentTaskId: null } : {}),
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
