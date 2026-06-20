import { apiClient } from "@api/axios";
import type { ApiSuccessResponse } from "@api/types";
import type { Attachment, PaginatedAttachments } from "../types/attachment.types";

export const attachmentApi = {
  list(taskId: string, params?: { page?: number; limit?: number }): Promise<PaginatedAttachments> {
    return apiClient
      .get<ApiSuccessResponse<PaginatedAttachments>>(`/tasks/${taskId}/attachments`, { params })
      .then((r) => r.data.data);
  },

  upload(taskId: string, file: File): Promise<Attachment> {
    const formData = new FormData();
    formData.append("file", file);

    return apiClient
      .post<ApiSuccessResponse<{ attachment: Attachment }>>(`/tasks/${taskId}/attachments`, formData)
      .then((r) => r.data.data.attachment);
  },

  remove(attachmentId: string): Promise<void> {
    return apiClient.delete(`/attachments/${attachmentId}`).then(() => undefined);
  },
};
