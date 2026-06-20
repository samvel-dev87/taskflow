import { useQuery } from "@tanstack/react-query";
import { workspaceApi } from "../api/workspace.api";

export function useWorkspaces(search?: string) {
  return useQuery({
    queryKey: ["workspaces", search ?? ""],
    queryFn: () => workspaceApi.list({ search, limit: 50 }),
  });
}

export function useWorkspace(id: string | undefined) {
  return useQuery({
    queryKey: ["workspaces", id],
    queryFn: () => workspaceApi.getById(id!),
    enabled: !!id,
  });
}

export function useWorkspaceMembers(workspaceId: string | undefined) {
  return useQuery({
    queryKey: ["workspaces", workspaceId, "members"],
    queryFn: () => workspaceApi.listMembers(workspaceId!),
    enabled: !!workspaceId,
  });
}
