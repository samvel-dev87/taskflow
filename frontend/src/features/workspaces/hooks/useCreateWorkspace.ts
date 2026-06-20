import { useMutation, useQueryClient } from "@tanstack/react-query";
import { workspaceApi } from "../api/workspace.api";
import type { CreateWorkspacePayload } from "../types/workspace.types";
import { useWorkspaceContext } from "../context/WorkspaceContext";

export function useCreateWorkspace() {
  const queryClient = useQueryClient();
  const { setActiveWorkspace } = useWorkspaceContext();

  return useMutation({
    mutationFn: (payload: CreateWorkspacePayload) => workspaceApi.create(payload),
    onSuccess: (workspace) => {
      queryClient.invalidateQueries({ queryKey: ["workspaces"] });
      setActiveWorkspace(workspace);
    },
  });
}
