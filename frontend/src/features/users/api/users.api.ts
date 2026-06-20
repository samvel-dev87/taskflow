import { apiClient } from "@api/axios";
import type { ApiSuccessResponse } from "@api/types";

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  avatarUrl: string | null;
  isEmailVerified: boolean;
  createdAt: string;
  hasPassword: boolean;
}

export interface PublicUserProfile {
  id: string;
  name: string;
  avatarUrl: string | null;
}

export interface WorkspaceUserProfile extends PublicUserProfile {
  email: string;
}

export interface UpdateProfilePayload {
  name?: string;
}

export interface ChangePasswordPayload {
  currentPassword: string;
  newPassword: string;
}

export const usersApi = {
  getMe(): Promise<UserProfile> {
    return apiClient
      .get<ApiSuccessResponse<{ user: UserProfile }>>("/users/me")
      .then((r) => r.data.data.user);
  },

  updateProfile(payload: UpdateProfilePayload): Promise<UserProfile> {
    return apiClient
      .patch<ApiSuccessResponse<{ user: UserProfile }>>("/users/me", payload)
      .then((r) => r.data.data.user);
  },

  uploadAvatar(file: File): Promise<UserProfile> {
    const formData = new FormData();
    formData.append("avatar", file);
    return apiClient
      .post<ApiSuccessResponse<{ user: UserProfile }>>("/users/me/avatar", formData)
      .then((r) => r.data.data.user);
  },

  changePassword(payload: ChangePasswordPayload): Promise<void> {
    return apiClient.patch("/users/me/password", payload).then(() => undefined);
  },

  getPublicProfile(userId: string): Promise<PublicUserProfile> {
    return apiClient
      .get<ApiSuccessResponse<{ profile: PublicUserProfile }>>(`/users/${userId}`)
      .then((r) => r.data.data.profile);
  },

  listWorkspaceProfiles(workspaceId: string): Promise<WorkspaceUserProfile[]> {
    return apiClient
      .get<ApiSuccessResponse<{ profiles: WorkspaceUserProfile[] }>>(`/users/workspace/${workspaceId}`)
      .then((r) => r.data.data.profiles);
  },
};
