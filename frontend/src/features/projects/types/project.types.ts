export interface Project {
  id: string;
  workspaceId: string;
  name: string;
  keyPrefix: string;
  description: string | null;
  color: string | null;
  isArchived: boolean;
  taskCount?: number;
  createdAt: string;
  updatedAt: string;
}

export interface CreateProjectPayload {
  name: string;
  keyPrefix: string;
  description?: string;
  color?: string;
}

export interface UpdateProjectPayload {
  name?: string;
  keyPrefix?: string;
  description?: string | null;
  color?: string | null;
  isArchived?: boolean;
}

export interface PaginatedProjects {
  items: Project[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPrevPage: boolean;
  };
}
