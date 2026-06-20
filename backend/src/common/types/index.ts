import type { Role } from "@prisma/client";

export interface JwtPayload {
  sub: string;
  email: string;
  name: string;
  jti?: string;
  iat?: number;
  exp?: number;
}

export interface AuthenticatedRequest {
  user: JwtPayload;
}

export interface WorkspaceMemberContext {
  workspaceId: string;
  userId: string;
  role: Role;
}

export type SortOrder = "asc" | "desc";

export interface CursorPaginationResult<T> {
  items: T[];
  nextCursor: string | null;
  hasMore: boolean;
}
