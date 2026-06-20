import { apiClient } from "@api/axios";
import type { ApiSuccessResponse } from "@api/types";
import type {
  AddMemberPayload,
  CreateWorkspacePayload,
  PaginatedWorkspaces,
  UpdateMemberRolePayload,
  UpdateWorkspacePayload,
  Workspace,
  WorkspaceMember,
} from "../types/workspace.types";

export const workspaceApi = {
  list(params?: { page?: number; limit?: number; search?: string }): Promise<PaginatedWorkspaces> {
    return apiClient
      .get<ApiSuccessResponse<PaginatedWorkspaces>>("/workspaces", { params })
      .then((r) => r.data.data);
  },

  getById(id: string): Promise<Workspace> {
    return apiClient
      .get<ApiSuccessResponse<{ workspace: Workspace }>>(`/workspaces/${id}`)
      .then((r) => r.data.data.workspace);
  },

  create(payload: CreateWorkspacePayload): Promise<Workspace> {
    return apiClient
      .post<ApiSuccessResponse<{ workspace: Workspace }>>("/workspaces", payload)
      .then((r) => r.data.data.workspace);
  },

  update(id: string, payload: UpdateWorkspacePayload): Promise<Workspace> {
    return apiClient
      .patch<ApiSuccessResponse<{ workspace: Workspace }>>(`/workspaces/${id}`, payload)
      .then((r) => r.data.data.workspace);
  },

  remove(id: string): Promise<void> {
    return apiClient.delete(`/workspaces/${id}`).then(() => undefined);
  },

  listMembers(id: string): Promise<WorkspaceMember[]> {
    return apiClient
      .get<ApiSuccessResponse<{ members: WorkspaceMember[] }>>(`/workspaces/${id}/members`)
      .then((r) => r.data.data.members);
  },

  addMember(id: string, payload: AddMemberPayload): Promise<WorkspaceMember> {
    return apiClient
      .post<ApiSuccessResponse<{ member: WorkspaceMember }>>(`/workspaces/${id}/members`, payload)
      .then((r) => r.data.data.member);
  },

  updateMemberRole(
    id: string,
    userId: string,
    payload: UpdateMemberRolePayload,
  ): Promise<WorkspaceMember> {
    return apiClient
      .patch<ApiSuccessResponse<{ member: WorkspaceMember }>>(
        `/workspaces/${id}/members/${userId}`,
        payload,
      )
      .then((r) => r.data.data.member);
  },

  removeMember(id: string, userId: string): Promise<void> {
    return apiClient.delete(`/workspaces/${id}/members/${userId}`).then(() => undefined);
  },
};
