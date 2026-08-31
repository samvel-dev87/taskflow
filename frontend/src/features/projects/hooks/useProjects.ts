import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { projectApi } from "../api/project.api";
import type { CreateProjectPayload, UpdateProjectPayload } from "../types/project.types";

export function useProjects(
  workspaceId: string | undefined,
  params?: { search?: string; includeArchived?: boolean },
) {
  return useQuery({
    queryKey: ["workspaces", workspaceId, "projects", params],
    queryFn: () => projectApi.list(workspaceId!, params),
    enabled: !!workspaceId,
  });
}

export function useProject(workspaceId: string | undefined, projectId: string | undefined) {
  return useQuery({
    queryKey: ["workspaces", workspaceId, "projects", projectId],
    queryFn: () => projectApi.getById(workspaceId!, projectId!),
    enabled: !!workspaceId && !!projectId,
  });
}

export function useCreateProject(workspaceId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: CreateProjectPayload) => projectApi.create(workspaceId, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["workspaces", workspaceId, "projects"] });
    },
  });
}

export function useUpdateProject(workspaceId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ projectId, ...payload }: UpdateProjectPayload & { projectId: string }) =>
      projectApi.update(workspaceId, projectId, payload),
    onSuccess: (updatedProject) => {
      queryClient.invalidateQueries({ queryKey: ["workspaces", workspaceId, "projects"] });
      queryClient.invalidateQueries({
        queryKey: ["workspaces", workspaceId, "projects", updatedProject.id],
      });
      queryClient.invalidateQueries({ queryKey: ["tasks", workspaceId, updatedProject.id] });
    },
  });
}

export function useDeleteProject(workspaceId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (projectId: string) => projectApi.remove(workspaceId, projectId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["workspaces", workspaceId, "projects"] });
    },
  });
}

export function useArchiveProject(workspaceId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ projectId, archive }: { projectId: string; archive: boolean }) =>
      archive ? projectApi.archive(workspaceId, projectId) : projectApi.unarchive(workspaceId, projectId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["workspaces", workspaceId, "projects"] });
    },
  });
}
