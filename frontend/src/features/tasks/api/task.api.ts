import { apiClient } from "@api/axios";
import type { ApiSuccessResponse } from "@api/types";
import type {
  CreateTaskPayload,
  MoveTaskPayload,
  PaginatedTasks,
  Task,
  TaskCategory,
  TaskPriority,
  UpdateTaskPayload,
} from "../types/task.types";

export const taskApi = {
  list(
    workspaceId: string,
    projectId: string,
    params?: {
      page?: number;
      limit?: number;
      search?: string;
      columnId?: string;
      priority?: TaskPriority;
      category?: TaskCategory;
      assigneeId?: string;
      includeArchived?: boolean;
    },
  ): Promise<PaginatedTasks> {
    return apiClient
      .get<ApiSuccessResponse<PaginatedTasks>>(
        `/workspaces/${workspaceId}/projects/${projectId}/tasks`,
        { params },
      )
      .then((r) => r.data.data);
  },

  getById(taskId: string): Promise<Task> {
    return apiClient
      .get<ApiSuccessResponse<{ task: Task }>>(`/tasks/${taskId}`)
      .then((r) => r.data.data.task);
  },

  create(workspaceId: string, projectId: string, payload: CreateTaskPayload): Promise<Task> {
    return apiClient
      .post<ApiSuccessResponse<{ task: Task }>>(
        `/workspaces/${workspaceId}/projects/${projectId}/tasks`,
        payload,
      )
      .then((r) => r.data.data.task);
  },

  update(taskId: string, payload: UpdateTaskPayload): Promise<Task> {
    return apiClient
      .patch<ApiSuccessResponse<{ task: Task }>>(`/tasks/${taskId}`, payload)
      .then((r) => r.data.data.task);
  },

  remove(taskId: string): Promise<void> {
    return apiClient.delete(`/tasks/${taskId}`).then(() => undefined);
  },

  updateColumn(taskId: string, columnId: string): Promise<Task> {
    return apiClient
      .patch<ApiSuccessResponse<{ task: Task }>>(`/tasks/${taskId}/status`, { columnId })
      .then((r) => r.data.data.task);
  },

  move(taskId: string, payload: MoveTaskPayload): Promise<Task> {
    return apiClient
      .patch<ApiSuccessResponse<{ task: Task }>>(`/tasks/${taskId}/move`, payload)
      .then((r) => r.data.data.task);
  },

  addAssignee(taskId: string, userId: string): Promise<Task> {
    return apiClient
      .post<ApiSuccessResponse<{ task: Task }>>(`/tasks/${taskId}/assignees`, { userId })
      .then((r) => r.data.data.task);
  },

  removeAssignee(taskId: string, userId: string): Promise<Task> {
    return apiClient
      .delete<ApiSuccessResponse<{ task: Task }>>(`/tasks/${taskId}/assignees/${userId}`)
      .then((r) => r.data.data.task);
  },
};
