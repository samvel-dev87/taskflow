import type { Role, Workspace, WorkspaceMember } from "@prisma/client";
import { slugify } from "@common/utils/slug.util";
import { parsePagination } from "@common/utils/pagination.util";
import { buildPaginationMeta } from "@common/utils/api-response.util";
import {
  BadRequestError,
  ConflictError,
  ForbiddenError,
  NotFoundError,
} from "@common/errors";
import * as workspaceRepository from "./workspace.repository";
import type {
  AddMemberDto,
  CreateWorkspaceDto,
  ListWorkspacesQuery,
  UpdateMemberRoleDto,
  UpdateWorkspaceDto,
  WorkspaceDto,
  WorkspaceMemberDto,
} from "./workspace.types";

const ADMIN_ROLES: Role[] = ["OWNER", "ADMIN"];
const ASSIGNABLE_ROLES: Role[] = ["ADMIN", "MEMBER", "VIEWER"];

function toWorkspaceDto(
  workspace: Workspace,
  extras?: { memberCount?: number; currentUserRole?: Role },
): WorkspaceDto {
  return {
    id: workspace.id,
    name: workspace.name,
    slug: workspace.slug,
    description: workspace.description,
    logoUrl: workspace.logoUrl,
    ownerId: workspace.ownerId,
    isActive: workspace.isActive,
    createdAt: workspace.createdAt,
    updatedAt: workspace.updatedAt,
    ...(extras?.memberCount !== undefined ? { memberCount: extras.memberCount } : {}),
    ...(extras?.currentUserRole ? { currentUserRole: extras.currentUserRole } : {}),
  };
}

function toMemberDto(
  member: WorkspaceMember & {
    user: { id: string; name: string; email: string; avatarUrl: string | null };
  },
): WorkspaceMemberDto {
  return {
    id: member.id,
    userId: member.userId,
    role: member.role,
    joinedAt: member.joinedAt,
    user: member.user,
  };
}

async function generateUniqueSlug(name: string, excludeId?: string): Promise<string> {
  const base = slugify(name) || "workspace";
  let slug = base;
  let counter = 1;

  while (await workspaceRepository.slugExists(slug, excludeId)) {
    slug = `${base}-${counter}`;
    counter += 1;
  }

  return slug;
}

function assertRole(memberRole: Role, allowed: Role[]): void {
  if (!allowed.includes(memberRole)) {
    throw new ForbiddenError("You do not have permission to perform this action");
  }
}

export async function createWorkspace(
  userId: string,
  dto: CreateWorkspaceDto,
): Promise<WorkspaceDto> {
  const slug = await generateUniqueSlug(dto.name);
  const workspace = await workspaceRepository.createWorkspaceWithOwner({
    name: dto.name,
    slug,
    description: dto.description,
    ownerId: userId,
  });

  return toWorkspaceDto(workspace, { memberCount: 1, currentUserRole: "OWNER" });
}

export async function listWorkspaces(userId: string, query: ListWorkspacesQuery) {
  const { page, limit, skip } = parsePagination(query.page, query.limit);
  const { items, total } = await workspaceRepository.findWorkspacesByUserId(
    userId,
    skip,
    limit,
    query.search,
  );

  return {
    items: items.map((workspace) =>
      toWorkspaceDto(workspace, {
        memberCount: workspace._count.members,
        currentUserRole: workspace.members[0]?.role,
      }),
    ),
    meta: buildPaginationMeta(total, page, limit),
  };
}

export async function getWorkspace(workspaceId: string, userId: string): Promise<WorkspaceDto> {
  const workspace = await workspaceRepository.findWorkspaceById(workspaceId);
  if (!workspace) throw new NotFoundError("Workspace not found");

  const membership = await workspaceRepository.findMembership(workspaceId, userId);
  if (!membership) throw new ForbiddenError("You are not a member of this workspace");

  const members = await workspaceRepository.listMembers(workspaceId);

  return toWorkspaceDto(workspace, {
    memberCount: members.length,
    currentUserRole: membership.role,
  });
}

export async function updateWorkspace(
  workspaceId: string,
  userId: string,
  dto: UpdateWorkspaceDto,
): Promise<WorkspaceDto> {
  const membership = await workspaceRepository.findMembership(workspaceId, userId);
  if (!membership) throw new ForbiddenError("You are not a member of this workspace");
  assertRole(membership.role, ADMIN_ROLES);

  const workspace = await workspaceRepository.findWorkspaceById(workspaceId);
  if (!workspace) throw new NotFoundError("Workspace not found");

  const updated = await workspaceRepository.updateWorkspace(workspaceId, dto);
  await workspaceRepository.logWorkspaceUpdated(workspaceId, userId, dto as Record<string, unknown>);

  const members = await workspaceRepository.listMembers(workspaceId);

  return toWorkspaceDto(updated, {
    memberCount: members.length,
    currentUserRole: membership.role,
  });
}

export async function deleteWorkspace(workspaceId: string, userId: string): Promise<void> {
  const membership = await workspaceRepository.findMembership(workspaceId, userId);
  if (!membership) throw new ForbiddenError("You are not a member of this workspace");
  assertRole(membership.role, ["OWNER"]);

  const workspace = await workspaceRepository.findWorkspaceById(workspaceId);
  if (!workspace) throw new NotFoundError("Workspace not found");

  await workspaceRepository.softDeleteWorkspace(workspaceId, userId);
}

export async function listMembers(workspaceId: string, userId: string): Promise<WorkspaceMemberDto[]> {
  const membership = await workspaceRepository.findMembership(workspaceId, userId);
  if (!membership) throw new ForbiddenError("You are not a member of this workspace");

  const members = await workspaceRepository.listMembers(workspaceId);
  return members.map(toMemberDto);
}

export async function addMember(
  workspaceId: string,
  actorId: string,
  dto: AddMemberDto,
): Promise<WorkspaceMemberDto> {
  const membership = await workspaceRepository.findMembership(workspaceId, actorId);
  if (!membership) throw new ForbiddenError("You are not a member of this workspace");
  assertRole(membership.role, ADMIN_ROLES);

  const role = dto.role ?? "MEMBER";
  if (role === "OWNER") {
    throw new BadRequestError("Cannot assign OWNER role when adding a member");
  }
  if (!ASSIGNABLE_ROLES.includes(role)) {
    throw new BadRequestError("Invalid role for new member");
  }

  const workspace = await workspaceRepository.findWorkspaceById(workspaceId);
  if (!workspace) throw new NotFoundError("Workspace not found");

  const user = await workspaceRepository.findUserByEmail(dto.email);
  if (!user) throw new NotFoundError("No user found with this email address");

  const existing = await workspaceRepository.findMembership(workspaceId, user.id);
  if (existing) throw new ConflictError("User is already a member of this workspace");

  const member = await workspaceRepository.addMember(workspaceId, user.id, role, actorId);
  return toMemberDto(member);
}

export async function updateMemberRole(
  workspaceId: string,
  targetUserId: string,
  actorId: string,
  dto: UpdateMemberRoleDto,
): Promise<WorkspaceMemberDto> {
  const actorMembership = await workspaceRepository.findMembership(workspaceId, actorId);
  if (!actorMembership) throw new ForbiddenError("You are not a member of this workspace");

  const targetMembership = await workspaceRepository.findMembership(workspaceId, targetUserId);
  if (!targetMembership) throw new NotFoundError("Member not found");

  if (dto.role === "OWNER" && actorMembership.role !== "OWNER") {
    throw new ForbiddenError("Only the workspace owner can assign the OWNER role");
  }

  if (targetMembership.role === "OWNER" && dto.role !== "OWNER") {
    const ownerCount = await workspaceRepository.countOwners(workspaceId);
    if (ownerCount <= 1) {
      throw new BadRequestError("Cannot change role of the only workspace owner");
    }
  }

  if (actorMembership.role === "ADMIN") {
    if (targetMembership.role === "OWNER" || targetMembership.role === "ADMIN") {
      throw new ForbiddenError("Admins cannot modify owner or admin roles");
    }
    if (dto.role === "OWNER" || dto.role === "ADMIN") {
      throw new ForbiddenError("Admins cannot assign owner or admin roles");
    }
  }

  const member = await workspaceRepository.updateMemberRole(
    workspaceId,
    targetUserId,
    dto.role,
    actorId,
  );
  return toMemberDto(member);
}

export async function removeMember(
  workspaceId: string,
  targetUserId: string,
  actorId: string,
): Promise<void> {
  const actorMembership = await workspaceRepository.findMembership(workspaceId, actorId);
  if (!actorMembership) throw new ForbiddenError("You are not a member of this workspace");
  assertRole(actorMembership.role, ADMIN_ROLES);

  const targetMembership = await workspaceRepository.findMembership(workspaceId, targetUserId);
  if (!targetMembership) throw new NotFoundError("Member not found");

  if (targetMembership.role === "OWNER") {
    const ownerCount = await workspaceRepository.countOwners(workspaceId);
    if (ownerCount <= 1) {
      throw new BadRequestError("Cannot remove the only workspace owner");
    }
  }

  if (actorMembership.role === "ADMIN" && targetMembership.role === "ADMIN") {
    throw new ForbiddenError("Admins cannot remove other admins");
  }

  await workspaceRepository.removeMember(workspaceId, targetUserId, actorId);
}

export async function getMembership(
  workspaceId: string,
  userId: string,
): Promise<{ workspaceId: string; userId: string; role: Role } | null> {
  const membership = await workspaceRepository.findMembership(workspaceId, userId);
  if (!membership) return null;
  return { workspaceId, userId, role: membership.role };
}
