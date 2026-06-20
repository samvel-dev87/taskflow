import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { QueryClient } from "@tanstack/react-query";
import { taskApi } from "../api/task.api";
import type {
  CreateTaskPayload,
  MoveTaskPayload,
  PaginatedTasks,
  Task,
  TaskCategory,
  TaskPriority,
  UpdateTaskPayload,
} from "../types/task.types";

function patchTaskInProjectCache(
  queryClient: QueryClient,
  workspaceId: string,
  projectId: string,
  updatedTask: Task,
): void {
  queryClient.setQueriesData<PaginatedTasks>(
    { queryKey: ["tasks", workspaceId, projectId] },
    (old) => {
      if (!old) return old;
      return {
        ...old,
        items: old.items.map((t) => (t.id === updatedTask.id ? updatedTask : t)),
      };
    },
  );
  queryClient.setQueryData(["tasks", updatedTask.id], updatedTask);
}

export function useTasks(
  workspaceId: string | undefined,
  projectId: string | undefined,
  params?: {
    search?: string;
    columnId?: string;
    priority?: TaskPriority;
    category?: TaskCategory;
    assigneeId?: string;
    includeArchived?: boolean;
    limit?: number;
  },
) {
  return useQuery({
    queryKey: ["tasks", workspaceId, projectId, params],
    queryFn: () => taskApi.list(workspaceId!, projectId!, { limit: 50, ...params }),
    enabled: !!workspaceId && !!projectId,
  });
}

export function useTask(taskId: string | undefined) {
  return useQuery({
    queryKey: ["tasks", taskId],
    queryFn: () => taskApi.getById(taskId!),
    enabled: !!taskId,
  });
}

export function useCreateTask(workspaceId: string, projectId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: CreateTaskPayload) => taskApi.create(workspaceId, projectId, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["tasks", workspaceId, projectId] });
      queryClient.invalidateQueries({ queryKey: ["workspaces", workspaceId, "projects"] });
    },
  });
}

export function useUpdateTask(workspaceId: string, projectId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ taskId, ...payload }: UpdateTaskPayload & { taskId: string }) =>
      taskApi.update(taskId, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["tasks"] });
      queryClient.invalidateQueries({ queryKey: ["workspaces", workspaceId, "projects"] });
    },
  });
}

export function useDeleteTask(workspaceId: string, projectId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (taskId: string) => taskApi.remove(taskId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["tasks", workspaceId, projectId] });
      queryClient.invalidateQueries({ queryKey: ["workspaces", workspaceId, "projects"] });
    },
  });
}

export function useUpdateTaskColumn(workspaceId: string, projectId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ taskId, columnId }: { taskId: string; columnId: string }) =>
      taskApi.updateColumn(taskId, columnId),
    onSuccess: (updatedTask) => {
      patchTaskInProjectCache(queryClient, workspaceId, projectId, updatedTask);
    },
  });
}

/** @deprecated use useUpdateTaskColumn */
export const useUpdateTaskStatus = useUpdateTaskColumn;

export function useMoveTask(workspaceId: string, projectId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ taskId, ...payload }: MoveTaskPayload & { taskId: string }) =>
      taskApi.move(taskId, payload),
    onSuccess: (updatedTask) => {
      patchTaskInProjectCache(queryClient, workspaceId, projectId, updatedTask);
    },
  });
}

export function useTaskAssignees(workspaceId: string, projectId: string) {
  const queryClient = useQueryClient();

  const addAssignee = useMutation({
    mutationFn: ({ taskId, userId }: { taskId: string; userId: string }) =>
      taskApi.addAssignee(taskId, userId),
    onSuccess: (updatedTask) => {
      patchTaskInProjectCache(queryClient, workspaceId, projectId, updatedTask);
    },
  });

  const removeAssignee = useMutation({
    mutationFn: ({ taskId, userId }: { taskId: string; userId: string }) =>
      taskApi.removeAssignee(taskId, userId),
    onSuccess: (updatedTask) => {
      patchTaskInProjectCache(queryClient, workspaceId, projectId, updatedTask);
    },
  });

  return { addAssignee, removeAssignee };
}
