import { apiClient } from "@api/axios";
import type { ApiSuccessResponse } from "@api/types";
import type {
  CreateProjectPayload,
  PaginatedProjects,
  Project,
  UpdateProjectPayload,
} from "../types/project.types";

export const projectApi = {
  list(
    workspaceId: string,
    params?: { page?: number; limit?: number; search?: string; includeArchived?: boolean },
  ): Promise<PaginatedProjects> {
    return apiClient
      .get<ApiSuccessResponse<PaginatedProjects>>(`/workspaces/${workspaceId}/projects`, { params })
      .then((r) => r.data.data);
  },

  getById(workspaceId: string, projectId: string): Promise<Project> {
    return apiClient
      .get<ApiSuccessResponse<{ project: Project }>>(`/workspaces/${workspaceId}/projects/${projectId}`)
      .then((r) => r.data.data.project);
  },

  create(workspaceId: string, payload: CreateProjectPayload): Promise<Project> {
    return apiClient
      .post<ApiSuccessResponse<{ project: Project }>>(`/workspaces/${workspaceId}/projects`, payload)
      .then((r) => r.data.data.project);
  },

  update(workspaceId: string, projectId: string, payload: UpdateProjectPayload): Promise<Project> {
    return apiClient
      .patch<ApiSuccessResponse<{ project: Project }>>(
        `/workspaces/${workspaceId}/projects/${projectId}`,
        payload,
      )
      .then((r) => r.data.data.project);
  },

  remove(workspaceId: string, projectId: string): Promise<void> {
    return apiClient
      .delete(`/workspaces/${workspaceId}/projects/${projectId}`)
      .then(() => undefined);
  },

  archive(workspaceId: string, projectId: string): Promise<Project> {
    return apiClient
      .post<ApiSuccessResponse<{ project: Project }>>(
        `/workspaces/${workspaceId}/projects/${projectId}/archive`,
      )
      .then((r) => r.data.data.project);
  },

  unarchive(workspaceId: string, projectId: string): Promise<Project> {
    return apiClient
      .post<ApiSuccessResponse<{ project: Project }>>(
        `/workspaces/${workspaceId}/projects/${projectId}/unarchive`,
      )
      .then((r) => r.data.data.project);
  },
};
