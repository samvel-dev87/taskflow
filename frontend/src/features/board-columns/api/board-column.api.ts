import { apiClient } from "@api/axios";
import type { ApiSuccessResponse } from "@api/types";
import type {
  BoardColumn,
  CreateBoardColumnPayload,
  DeleteBoardColumnPayload,
  ReorderBoardColumnsPayload,
  UpdateBoardColumnPayload,
} from "../types/board-column.types";

export const boardColumnApi = {
  list(workspaceId: string, projectId: string): Promise<BoardColumn[]> {
    return apiClient
      .get<ApiSuccessResponse<{ columns: BoardColumn[] }>>(
        `/workspaces/${workspaceId}/projects/${projectId}/board-columns`,
      )
      .then((r) => r.data.data.columns);
  },

  create(
    workspaceId: string,
    projectId: string,
    payload: CreateBoardColumnPayload,
  ): Promise<BoardColumn> {
    return apiClient
      .post<ApiSuccessResponse<{ column: BoardColumn }>>(
        `/workspaces/${workspaceId}/projects/${projectId}/board-columns`,
        payload,
      )
      .then((r) => r.data.data.column);
  },

  update(
    workspaceId: string,
    projectId: string,
    columnId: string,
    payload: UpdateBoardColumnPayload,
  ): Promise<BoardColumn> {
    return apiClient
      .patch<ApiSuccessResponse<{ column: BoardColumn }>>(
        `/workspaces/${workspaceId}/projects/${projectId}/board-columns/${columnId}`,
        payload,
      )
      .then((r) => r.data.data.column);
  },

  remove(
    workspaceId: string,
    projectId: string,
    columnId: string,
    payload?: DeleteBoardColumnPayload,
  ): Promise<void> {
    return apiClient
      .delete(`/workspaces/${workspaceId}/projects/${projectId}/board-columns/${columnId}`, {
        data: payload,
      })
      .then(() => undefined);
  },

  reorder(
    workspaceId: string,
    projectId: string,
    payload: ReorderBoardColumnsPayload,
  ): Promise<BoardColumn[]> {
    return apiClient
      .put<ApiSuccessResponse<{ columns: BoardColumn[] }>>(
        `/workspaces/${workspaceId}/projects/${projectId}/board-columns/reorder`,
        payload,
      )
      .then((r) => r.data.data.columns);
  },
};
