import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { boardColumnApi } from "../api/board-column.api";
import type {
  CreateBoardColumnPayload,
  DeleteBoardColumnPayload,
  ReorderBoardColumnsPayload,
  UpdateBoardColumnPayload,
} from "../types/board-column.types";

export function useBoardColumns(workspaceId: string | undefined, projectId: string | undefined) {
  return useQuery({
    queryKey: ["board-columns", workspaceId, projectId],
    queryFn: () => boardColumnApi.list(workspaceId!, projectId!),
    enabled: !!workspaceId && !!projectId,
  });
}

export function useCreateBoardColumn(workspaceId: string, projectId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: CreateBoardColumnPayload) =>
      boardColumnApi.create(workspaceId, projectId, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["board-columns", workspaceId, projectId] });
    },
  });
}

export function useUpdateBoardColumn(workspaceId: string, projectId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ columnId, ...payload }: UpdateBoardColumnPayload & { columnId: string }) =>
      boardColumnApi.update(workspaceId, projectId, columnId, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["board-columns", workspaceId, projectId] });
      queryClient.invalidateQueries({ queryKey: ["tasks", workspaceId, projectId] });
    },
  });
}

export function useDeleteBoardColumn(workspaceId: string, projectId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      columnId,
      ...payload
    }: DeleteBoardColumnPayload & { columnId: string }) =>
      boardColumnApi.remove(workspaceId, projectId, columnId, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["board-columns", workspaceId, projectId] });
      queryClient.invalidateQueries({ queryKey: ["tasks", workspaceId, projectId] });
    },
  });
}

export function useReorderBoardColumns(workspaceId: string, projectId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: ReorderBoardColumnsPayload) =>
      boardColumnApi.reorder(workspaceId, projectId, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["board-columns", workspaceId, projectId] });
    },
  });
}
