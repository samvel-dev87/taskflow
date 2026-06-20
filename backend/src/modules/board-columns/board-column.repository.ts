import type { Prisma, ProjectBoardColumn } from "@prisma/client";
import { prisma } from "@config/database";
import { DEFAULT_BOARD_COLUMNS } from "./default-board-columns";

export async function createDefaultColumnsForProject(
  tx: Prisma.TransactionClient,
  projectId: string,
): Promise<ProjectBoardColumn[]> {
  const columns: ProjectBoardColumn[] = [];

  for (const def of DEFAULT_BOARD_COLUMNS) {
    const column = await tx.projectBoardColumn.create({
      data: {
        projectId,
        name: def.name,
        color: def.color,
        position: def.position,
        isDone: def.isDone,
      },
    });
    columns.push(column);
  }

  return columns;
}

export async function findColumnsByProject(projectId: string): Promise<ProjectBoardColumn[]> {
  return prisma.projectBoardColumn.findMany({
    where: { projectId },
    orderBy: { position: "asc" },
  });
}

export async function findColumnById(
  projectId: string,
  columnId: string,
): Promise<ProjectBoardColumn | null> {
  return prisma.projectBoardColumn.findFirst({
    where: { id: columnId, projectId },
  });
}

export async function findFirstColumn(projectId: string): Promise<ProjectBoardColumn | null> {
  return prisma.projectBoardColumn.findFirst({
    where: { projectId },
    orderBy: { position: "asc" },
  });
}

export async function countColumns(projectId: string): Promise<number> {
  return prisma.projectBoardColumn.count({ where: { projectId } });
}

export async function countTasksInColumn(columnId: string): Promise<number> {
  return prisma.task.count({
    where: { columnId, deletedAt: null, isArchived: false },
  });
}

export interface CreateColumnData {
  projectId: string;
  name: string;
  color?: string;
  position: number;
}

export async function createColumn(data: CreateColumnData): Promise<ProjectBoardColumn> {
  return prisma.projectBoardColumn.create({
    data: {
      projectId: data.projectId,
      name: data.name,
      color: data.color ?? "#6366f1",
      position: data.position,
    },
  });
}

export async function updateColumn(
  columnId: string,
  data: { name?: string; color?: string },
): Promise<ProjectBoardColumn> {
  return prisma.projectBoardColumn.update({
    where: { id: columnId },
    data,
  });
}

export async function deleteColumn(columnId: string): Promise<void> {
  await prisma.projectBoardColumn.delete({ where: { id: columnId } });
}

export async function moveTasksToColumn(fromColumnId: string, toColumnId: string): Promise<void> {
  await prisma.task.updateMany({
    where: { columnId: fromColumnId, deletedAt: null },
    data: { columnId: toColumnId },
  });
}

export async function reorderColumns(projectId: string, orderedIds: string[]): Promise<ProjectBoardColumn[]> {
  return prisma.$transaction(async (tx) => {
    for (let i = 0; i < orderedIds.length; i++) {
      await tx.projectBoardColumn.update({
        where: { id: orderedIds[i]! },
        data: { position: i },
      });
    }
    return tx.projectBoardColumn.findMany({
      where: { projectId },
      orderBy: { position: "asc" },
    });
  });
}

export async function getMaxColumnPosition(projectId: string): Promise<number> {
  const result = await prisma.projectBoardColumn.aggregate({
    where: { projectId },
    _max: { position: true },
  });
  return result._max.position ?? -1;
}

export async function ensureDefaultColumnsForProject(
  projectId: string,
): Promise<ProjectBoardColumn[]> {
  const existing = await findColumnsByProject(projectId);
  if (existing.length > 0) return existing;

  return prisma.$transaction(async (tx) => {
    return createDefaultColumnsForProject(tx, projectId);
  });
}
