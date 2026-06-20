import { apiClient } from "@api/axios";
import type { ApiSuccessResponse } from "@api/types";
import type { Friend, FriendRequest, FriendRequestsResponse, FriendSuggestion } from "../types/friend.types";

export const friendsApi = {
  listFriends(): Promise<Friend[]> {
    return apiClient
      .get<ApiSuccessResponse<{ friends: Friend[] }>>("/friends")
      .then((r) => r.data.data.friends);
  },

  listRequests(): Promise<FriendRequestsResponse> {
    return apiClient
      .get<ApiSuccessResponse<FriendRequestsResponse>>("/friends/requests")
      .then((r) => r.data.data);
  },

  listSuggestions(): Promise<FriendSuggestion[]> {
    return apiClient
      .get<ApiSuccessResponse<{ suggestions: FriendSuggestion[] }>>("/friends/suggestions")
      .then((r) => r.data.data.suggestions);
  },

  sendRequest(payload: { userId?: string; email?: string }): Promise<FriendRequest> {
    return apiClient
      .post<ApiSuccessResponse<{ request: FriendRequest }>>("/friends/requests", payload)
      .then((r) => r.data.data.request);
  },

  respondRequest(id: string, action: "accept" | "decline"): Promise<{ request: FriendRequest; friendship?: Friend }> {
    return apiClient
      .patch<ApiSuccessResponse<{ request: FriendRequest; friendship?: Friend }>>(`/friends/requests/${id}`, { action })
      .then((r) => r.data.data);
  },

  removeFriend(userId: string): Promise<void> {
    return apiClient.delete(`/friends/${userId}`).then(() => undefined);
  },
};
