import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { friendsApi } from "../api/friends.api";

export function useFriends() {
  return useQuery({
    queryKey: ["friends"],
    queryFn: () => friendsApi.listFriends(),
  });
}

export function useFriendRequests() {
  return useQuery({
    queryKey: ["friends", "requests"],
    queryFn: () => friendsApi.listRequests(),
  });
}

export function useFriendSuggestions() {
  return useQuery({
    queryKey: ["friends", "suggestions"],
    queryFn: () => friendsApi.listSuggestions(),
  });
}

export function useSendFriendRequest() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: friendsApi.sendRequest,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["friends", "requests"] });
      queryClient.invalidateQueries({ queryKey: ["friends", "suggestions"] });
    },
  });
}

export function useRespondFriendRequest() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, action }: { id: string; action: "accept" | "decline" }) =>
      friendsApi.respondRequest(id, action),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["friends"] });
      queryClient.invalidateQueries({ queryKey: ["friends", "requests"] });
      queryClient.invalidateQueries({ queryKey: ["friends", "suggestions"] });
    },
  });
}

export function useRemoveFriend() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (userId: string) => friendsApi.removeFriend(userId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["friends"] });
    },
  });
}
