import type { Project } from "@prisma/client";
import { parsePagination } from "@common/utils/pagination.util";
import { buildPaginationMeta } from "@common/utils/api-response.util";
import { BadRequestError, ForbiddenError, NotFoundError } from "@common/errors";
import * as workspaceRepository from "@modules/workspaces/workspace.repository";
import * as projectRepository from "./project.repository";
import type {
  CreateProjectDto,
  ListProjectsQuery,
  ProjectDto,
  UpdateProjectDto,
} from "./project.types";

const ADMIN_ROLES = ["OWNER", "ADMIN"] as const;

function toProjectDto(project: Project & { _count?: { tasks: number } }): ProjectDto {
  return {
    id: project.id,
    workspaceId: project.workspaceId,
    name: project.name,
    keyPrefix: project.keyPrefix,
    description: project.description,
    color: project.color,
    isArchived: project.isArchived,
    taskCount: project._count?.tasks,
    createdAt: project.createdAt,
    updatedAt: project.updatedAt,
  };
}

function assertCanMutate(role: string): void {
  if (!ADMIN_ROLES.includes(role as (typeof ADMIN_ROLES)[number])) {
    throw new ForbiddenError("You do not have permission to perform this action");
  }
}

async function assertMembership(workspaceId: string, userId: string) {
  const membership = await workspaceRepository.findMembership(workspaceId, userId);
  if (!membership) throw new ForbiddenError("You are not a member of this workspace");
  return membership;
}

export async function createProject(
  workspaceId: string,
  userId: string,
  dto: CreateProjectDto,
): Promise<ProjectDto> {
  const membership = await assertMembership(workspaceId, userId);
  assertCanMutate(membership.role);

  const existingPrefix = await projectRepository.findProjectKeyPrefixInWorkspace(
    workspaceId,
    dto.keyPrefix,
  );
  if (existingPrefix) {
    throw new BadRequestError(`Key prefix "${dto.keyPrefix}" is already used in this workspace`);
  }

  const project = await projectRepository.createProject({
    workspaceId,
    name: dto.name,
    keyPrefix: dto.keyPrefix,
    description: dto.description,
    color: dto.color ?? "#6366f1",
    userId,
  });

  return toProjectDto(project);
}

export async function listProjects(
  workspaceId: string,
  userId: string,
  query: ListProjectsQuery,
) {
  await assertMembership(workspaceId, userId);

  const { page, limit, skip } = parsePagination(query.page, query.limit);
  const { items, total } = await projectRepository.findProjectsByWorkspace(
    workspaceId,
    skip,
    limit,
    query.search,
    query.includeArchived,
  );

  return {
    items: items.map(toProjectDto),
    meta: buildPaginationMeta(total, page, limit),
  };
}

export async function getProject(
  workspaceId: string,
  projectId: string,
  userId: string,
): Promise<ProjectDto> {
  await assertMembership(workspaceId, userId);

  const project = await projectRepository.findProjectById(workspaceId, projectId);
  if (!project) throw new NotFoundError("Project not found");

  return toProjectDto(project);
}

export async function updateProject(
  workspaceId: string,
  projectId: string,
  userId: string,
  dto: UpdateProjectDto,
): Promise<ProjectDto> {
  const membership = await assertMembership(workspaceId, userId);
  assertCanMutate(membership.role);

  const existing = await projectRepository.findProjectById(workspaceId, projectId);
  if (!existing) throw new NotFoundError("Project not found");

  if (dto.keyPrefix && dto.keyPrefix !== existing.keyPrefix) {
    const conflicting = await projectRepository.findProjectKeyPrefixInWorkspace(
      workspaceId,
      dto.keyPrefix,
      projectId,
    );
    if (conflicting) {
      throw new BadRequestError(`Key prefix "${dto.keyPrefix}" is already used in this workspace`);
    }
  }

  const project = await projectRepository.updateProject(workspaceId, projectId, dto, userId);
  return toProjectDto(project);
}

export async function deleteProject(
  workspaceId: string,
  projectId: string,
  userId: string,
): Promise<void> {
  const membership = await assertMembership(workspaceId, userId);
  assertCanMutate(membership.role);

  const existing = await projectRepository.findProjectById(workspaceId, projectId);
  if (!existing) throw new NotFoundError("Project not found");

  await projectRepository.softDeleteProject(workspaceId, projectId, userId);
}

export async function archiveProject(
  workspaceId: string,
  projectId: string,
  userId: string,
  isArchived: boolean,
): Promise<ProjectDto> {
  return updateProject(workspaceId, projectId, userId, { isArchived });
}
