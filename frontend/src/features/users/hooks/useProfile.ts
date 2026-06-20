import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { usersApi } from "../api/users.api";
import type { ChangePasswordPayload, UpdateProfilePayload } from "../api/users.api";

export function useProfile() {
  return useQuery({
    queryKey: ["users", "me"],
    queryFn: () => usersApi.getMe(),
  });
}

export function useUpdateProfile() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: UpdateProfilePayload) => usersApi.updateProfile(payload),
    onSuccess: (user) => {
      queryClient.setQueryData(["users", "me"], user);
      queryClient.setQueryData(["auth", "me"], {
        id: user.id,
        name: user.name,
        email: user.email,
        avatarUrl: user.avatarUrl,
        isEmailVerified: user.isEmailVerified,
        createdAt: user.createdAt,
      });
    },
  });
}

export function useUploadAvatar() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (file: File) => usersApi.uploadAvatar(file),
    onSuccess: (user) => {
      queryClient.setQueryData(["users", "me"], user);
      queryClient.setQueryData(["auth", "me"], {
        id: user.id,
        name: user.name,
        email: user.email,
        avatarUrl: user.avatarUrl,
        isEmailVerified: user.isEmailVerified,
        createdAt: user.createdAt,
      });
    },
  });
}

export function useChangePassword() {
  return useMutation({
    mutationFn: (payload: ChangePasswordPayload) => usersApi.changePassword(payload),
  });
}

export function useWorkspaceProfiles(workspaceId: string | undefined) {
  return useQuery({
    queryKey: ["users", "workspace", workspaceId],
    queryFn: () => usersApi.listWorkspaceProfiles(workspaceId!),
    enabled: !!workspaceId,
  });
}
