import type { Role } from "@prisma/client";
import type { ProjectBoardColumn } from "@prisma/client";
import { BadRequestError, ForbiddenError, NotFoundError } from "@common/errors";
import * as workspaceRepository from "@modules/workspaces/workspace.repository";
import * as taskRepository from "@modules/tasks/task.repository";
import * as boardColumnRepository from "./board-column.repository";
import type {
  BoardColumnDto,
  CreateBoardColumnDto,
  DeleteBoardColumnDto,
  ReorderBoardColumnsDto,
  UpdateBoardColumnDto,
} from "./board-column.types";

const MANAGE_ROLES: Role[] = ["OWNER", "ADMIN"];

function toDto(column: ProjectBoardColumn): BoardColumnDto {
  return {
    id: column.id,
    projectId: column.projectId,
    name: column.name,
    color: column.color,
    position: column.position,
    isDone: column.isDone,
    createdAt: column.createdAt,
    updatedAt: column.updatedAt,
  };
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

function assertCanManageBoard(role: Role): void {
  if (!MANAGE_ROLES.includes(role)) {
    throw new ForbiddenError("Only workspace owners and admins can configure the board");
  }
}

export async function listColumns(
  workspaceId: string,
  projectId: string,
  userId: string,
): Promise<BoardColumnDto[]> {
  await assertProjectAccess(workspaceId, projectId, userId);

  let columns = await boardColumnRepository.findColumnsByProject(projectId);
  if (columns.length === 0) {
    columns = await boardColumnRepository.ensureDefaultColumnsForProject(projectId);
  }

  return columns.map(toDto);
}

export async function createColumn(
  workspaceId: string,
  projectId: string,
  userId: string,
  dto: CreateBoardColumnDto,
): Promise<BoardColumnDto> {
  const role = await assertProjectAccess(workspaceId, projectId, userId);
  assertCanManageBoard(role);

  const count = await boardColumnRepository.countColumns(projectId);
  if (count >= 12) {
    throw new BadRequestError("A board can have at most 12 columns");
  }

  const maxPosition = await boardColumnRepository.getMaxColumnPosition(projectId);
  const column = await boardColumnRepository.createColumn({
    projectId,
    name: dto.name,
    color: dto.color,
    position: maxPosition + 1,
  });

  return toDto(column);
}

export async function updateColumn(
  workspaceId: string,
  projectId: string,
  columnId: string,
  userId: string,
  dto: UpdateBoardColumnDto,
): Promise<BoardColumnDto> {
  const role = await assertProjectAccess(workspaceId, projectId, userId);
  assertCanManageBoard(role);

  const column = await boardColumnRepository.findColumnById(projectId, columnId);
  if (!column) throw new NotFoundError("Board column not found");

  const updated = await boardColumnRepository.updateColumn(columnId, dto);
  return toDto(updated);
}

export async function deleteColumn(
  workspaceId: string,
  projectId: string,
  columnId: string,
  userId: string,
  dto: DeleteBoardColumnDto,
): Promise<void> {
  const role = await assertProjectAccess(workspaceId, projectId, userId);
  assertCanManageBoard(role);

  const column = await boardColumnRepository.findColumnById(projectId, columnId);
  if (!column) throw new NotFoundError("Board column not found");

  const totalColumns = await boardColumnRepository.countColumns(projectId);
  if (totalColumns <= 1) {
    throw new BadRequestError("The board must have at least one column");
  }

  const taskCount = await boardColumnRepository.countTasksInColumn(columnId);
  if (taskCount > 0) {
    if (!dto.moveToColumnId) {
      throw new BadRequestError(
        "This column has tasks. Provide moveToColumnId to move them to another column.",
      );
    }
    if (dto.moveToColumnId === columnId) {
      throw new BadRequestError("moveToColumnId must be a different column");
    }
    const target = await boardColumnRepository.findColumnById(projectId, dto.moveToColumnId);
    if (!target) throw new NotFoundError("Target column not found");

    await boardColumnRepository.moveTasksToColumn(columnId, dto.moveToColumnId);
  }

  await boardColumnRepository.deleteColumn(columnId);

  const remaining = await boardColumnRepository.findColumnsByProject(projectId);
  await boardColumnRepository.reorderColumns(
    projectId,
    remaining.map((c) => c.id),
  );
}

export async function reorderColumns(
  workspaceId: string,
  projectId: string,
  userId: string,
  dto: ReorderBoardColumnsDto,
): Promise<BoardColumnDto[]> {
  const role = await assertProjectAccess(workspaceId, projectId, userId);
  assertCanManageBoard(role);

  const existing = await boardColumnRepository.findColumnsByProject(projectId);
  if (dto.columnIds.length !== existing.length) {
    throw new BadRequestError("columnIds must include every board column");
  }

  const existingIds = new Set(existing.map((c) => c.id));
  for (const id of dto.columnIds) {
    if (!existingIds.has(id)) {
      throw new BadRequestError("Invalid column ID in reorder list");
    }
  }

  const columns = await boardColumnRepository.reorderColumns(projectId, dto.columnIds);
  return columns.map(toDto);
}
