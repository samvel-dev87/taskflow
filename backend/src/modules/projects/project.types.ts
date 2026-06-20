export interface CreateProjectDto {
  name: string;
  description?: string;
  color?: string;
}

export interface UpdateProjectDto {
  name?: string;
  description?: string | null;
  color?: string | null;
  isArchived?: boolean;
}

export interface ListProjectsQuery {
  page?: number;
  limit?: number;
  search?: string;
  includeArchived?: boolean;
}

export interface ProjectDto {
  id: string;
  workspaceId: string;
  name: string;
  description: string | null;
  color: string | null;
  isArchived: boolean;
  taskCount?: number;
  createdAt: Date;
  updatedAt: Date;
}
