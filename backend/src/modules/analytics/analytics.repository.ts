import { prisma } from "@config/database";

const userSelect = {
  id: true,
  name: true,
  avatarUrl: true,
} as const;

export async function getMemberWorkspaceIds(userId: string): Promise<string[]> {
  const memberships = await prisma.workspaceMember.findMany({
    where: { userId, workspace: { deletedAt: null } },
    select: { workspaceId: true },
  });
  return memberships.map((m) => m.workspaceId);
}

export async function findWorkspaceName(workspaceId: string): Promise<string | null> {
  const workspace = await prisma.workspace.findFirst({
    where: { id: workspaceId, deletedAt: null },
    select: { name: true },
  });
  return workspace?.name ?? null;
}

function taskScope(workspaceIds: string[]) {
  return {
    deletedAt: null,
    isArchived: false,
    project: { workspaceId: { in: workspaceIds }, deletedAt: null },
  };
}

export async function countTaskStats(workspaceIds: string[]): Promise<{
  completed: number;
  inProgress: number;
  overdue: number;
  total: number;
}> {
  if (workspaceIds.length === 0) {
    return { completed: 0, inProgress: 0, overdue: 0, total: 0 };
  }

  const scope = taskScope(workspaceIds);
  const now = new Date();

  const [completed, inProgress, overdue, total] = await Promise.all([
    prisma.task.count({ where: { ...scope, column: { isDone: true } } }),
    prisma.task.count({ where: { ...scope, column: { isDone: false } } }),
    prisma.task.count({
      where: {
        ...scope,
        column: { isDone: false },
        dueDate: { lt: now },
      },
    }),
    prisma.task.count({ where: scope }),
  ]);

  return { completed, inProgress, overdue, total };
}

export async function countMembers(workspaceIds: string[]): Promise<number> {
  if (workspaceIds.length === 0) return 0;

  return prisma.workspaceMember.count({
    where: { workspaceId: { in: workspaceIds } },
  });
}

const taskListSelect = {
  id: true,
  title: true,
  ticketNumber: true,
  priority: true,
  dueDate: true,
  updatedAt: true,
  column: { select: { name: true, color: true, isDone: true } },
  project: { select: { id: true, name: true, workspaceId: true, keyPrefix: true } },
} as const;

export async function findRecentTasks(workspaceIds: string[], limit: number) {
  if (workspaceIds.length === 0) return [];

  return prisma.task.findMany({
    where: taskScope(workspaceIds),
    orderBy: { updatedAt: "desc" },
    take: limit,
    select: taskListSelect,
  });
}

export async function findCompletedTasks(workspaceIds: string[], limit: number) {
  if (workspaceIds.length === 0) return [];

  return prisma.task.findMany({
    where: { ...taskScope(workspaceIds), column: { isDone: true } },
    orderBy: { updatedAt: "desc" },
    take: limit,
    select: taskListSelect,
  });
}

export async function findInProgressTasks(workspaceIds: string[], limit: number) {
  if (workspaceIds.length === 0) return [];

  return prisma.task.findMany({
    where: { ...taskScope(workspaceIds), column: { isDone: false } },
    orderBy: { updatedAt: "desc" },
    take: limit,
    select: taskListSelect,
  });
}

export async function findOverdueTasks(workspaceIds: string[], limit: number) {
  if (workspaceIds.length === 0) return [];

  const now = new Date();

  return prisma.task.findMany({
    where: {
      ...taskScope(workspaceIds),
      column: { isDone: false },
      dueDate: { lt: now },
    },
    orderBy: { dueDate: "asc" },
    take: limit,
    select: taskListSelect,
  });
}

export async function findWorkspaceMembersList(workspaceIds: string[]) {
  if (workspaceIds.length === 0) return [];

  return prisma.workspaceMember.findMany({
    where: { workspaceId: { in: workspaceIds } },
    orderBy: [{ workspaceId: "asc" }, { joinedAt: "asc" }],
    select: {
      id: true,
      role: true,
      joinedAt: true,
      user: { select: { id: true, name: true, email: true, avatarUrl: true } },
    },
  });
}

export async function findRecentActivity(workspaceIds: string[], limit: number) {
  if (workspaceIds.length === 0) return [];

  return prisma.activityLog.findMany({
    where: { workspaceId: { in: workspaceIds } },
    orderBy: { createdAt: "desc" },
    take: limit,
    include: {
      user: { select: userSelect },
      project: { select: { id: true, name: true } },
      task: {
        select: {
          id: true,
          title: true,
          ticketNumber: true,
          project: { select: { keyPrefix: true } },
        },
      },
    },
  });
}

export async function isWorkspaceMember(workspaceId: string, userId: string): Promise<boolean> {
  const member = await prisma.workspaceMember.findUnique({
    where: { workspaceId_userId: { workspaceId, userId } },
    select: { id: true },
  });
  return !!member;
}
