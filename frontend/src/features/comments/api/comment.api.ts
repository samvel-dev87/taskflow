import { apiClient } from "@api/axios";
import type { ApiSuccessResponse } from "@api/types";
import type {
  Comment,
  CreateCommentPayload,
  PaginatedComments,
  UpdateCommentPayload,
} from "../types/comment.types";

export const commentApi = {
  list(taskId: string, params?: { page?: number; limit?: number }): Promise<PaginatedComments> {
    return apiClient
      .get<ApiSuccessResponse<PaginatedComments>>(`/tasks/${taskId}/comments`, { params })
      .then((r) => r.data.data);
  },

  create(taskId: string, payload: CreateCommentPayload): Promise<Comment> {
    return apiClient
      .post<ApiSuccessResponse<{ comment: Comment }>>(`/tasks/${taskId}/comments`, payload)
      .then((r) => r.data.data.comment);
  },

  update(commentId: string, payload: UpdateCommentPayload): Promise<Comment> {
    return apiClient
      .patch<ApiSuccessResponse<{ comment: Comment }>>(`/comments/${commentId}`, payload)
      .then((r) => r.data.data.comment);
  },

  remove(commentId: string): Promise<void> {
    return apiClient.delete(`/comments/${commentId}`).then(() => undefined);
  },
};
