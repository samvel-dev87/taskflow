import type { Role } from "@prisma/client";

export interface CreateWorkspaceDto {
  name: string;
  description?: string;
}

export interface UpdateWorkspaceDto {
  name?: string;
  description?: string;
  logoUrl?: string | null;
}

export interface AddMemberDto {
  email: string;
  role?: Role;
}

export interface UpdateMemberRoleDto {
  role: Role;
}

export interface WorkspaceMemberUserDto {
  id: string;
  name: string;
  email: string;
  avatarUrl: string | null;
}

export interface WorkspaceMemberDto {
  id: string;
  userId: string;
  role: Role;
  joinedAt: Date;
  user: WorkspaceMemberUserDto;
}

export interface WorkspaceDto {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  logoUrl: string | null;
  ownerId: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
  memberCount?: number;
  currentUserRole?: Role;
}

export interface ListWorkspacesQuery {
  page?: number;
  limit?: number;
  search?: string;
}
