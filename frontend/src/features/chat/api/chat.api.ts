import { apiClient } from "@api/axios";
import type { ApiSuccessResponse } from "@api/types";
import type { ChatConversation, ChatMessage, RtcConfig } from "../types/chat.types";

export const chatApi = {
  listConversations(): Promise<ChatConversation[]> {
    return apiClient
      .get<ApiSuccessResponse<{ conversations: ChatConversation[] }>>("/chat/conversations")
      .then((r) => r.data.data.conversations);
  },

  unreadCount(): Promise<number> {
    return apiClient
      .get<ApiSuccessResponse<{ count: number }>>("/chat/unread-count")
      .then((r) => r.data.data.count);
  },

  createConversation(
    payload:
      | { type: "direct"; userId: string }
      | { type: "group"; name: string; memberIds: string[] },
  ): Promise<ChatConversation> {
    return apiClient
      .post<ApiSuccessResponse<{ conversation: ChatConversation }>>("/chat/conversations", payload)
      .then((r) => r.data.data.conversation);
  },

  getConversation(id: string): Promise<ChatConversation> {
    return apiClient
      .get<ApiSuccessResponse<{ conversation: ChatConversation }>>(`/chat/conversations/${id}`)
      .then((r) => r.data.data.conversation);
  },

  listMessages(conversationId: string, params?: { cursor?: string; limit?: number }): Promise<{
    items: ChatMessage[];
    hasMore: boolean;
  }> {
    return apiClient
      .get<ApiSuccessResponse<{ items: ChatMessage[]; hasMore: boolean }>>(
        `/chat/conversations/${conversationId}/messages`,
        { params },
      )
      .then((r) => r.data.data);
  },

  sendMessage(conversationId: string, content: string): Promise<ChatMessage> {
    return apiClient
      .post<ApiSuccessResponse<{ message: ChatMessage }>>(`/chat/conversations/${conversationId}/messages`, {
        content,
      })
      .then((r) => r.data.data.message);
  },

  editMessage(messageId: string, content: string): Promise<ChatMessage> {
    return apiClient
      .patch<ApiSuccessResponse<{ message: ChatMessage }>>(`/chat/messages/${messageId}`, { content })
      .then((r) => r.data.data.message);
  },

  deleteMessage(messageId: string): Promise<ChatMessage> {
    return apiClient
      .delete<ApiSuccessResponse<{ message: ChatMessage }>>(`/chat/messages/${messageId}`)
      .then((r) => r.data.data.message);
  },

  markRead(conversationId: string, messageId?: string): Promise<void> {
    return apiClient
      .post(`/chat/conversations/${conversationId}/read`, { messageId })
      .then(() => undefined);
  },

  getRtcConfig(): Promise<RtcConfig> {
    return apiClient
      .get<ApiSuccessResponse<RtcConfig>>("/chat/rtc-config")
      .then((r) => r.data.data);
  },
};
