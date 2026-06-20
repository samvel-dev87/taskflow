import { useMutation, useQueryClient } from "@tanstack/react-query";
import { disconnectSocket } from "@/lib/socket-client";
import { authApi } from "../api/auth.api";

export function useLogout() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => authApi.logout(),
    onSuccess: () => {
      disconnectSocket();
      queryClient.setQueryData(["auth", "me"], null);
      queryClient.clear();
    },
  });
}
