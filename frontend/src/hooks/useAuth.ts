import { useQuery, useQueryClient } from "@tanstack/react-query";
import { authApi } from "@features/auth/api/auth.api";
import type { AuthUser } from "@features/auth/types/auth.types";

export function useAuth() {
  const queryClient = useQueryClient();

  const { data: user, isLoading, isFetching } = useQuery<AuthUser | null>({
    queryKey: ["auth", "me"],
    queryFn: () => authApi.getMe().catch(() => null),
    staleTime: 5 * 60 * 1000,
    retry: false,
  });

  function clearAuth(): void {
    queryClient.setQueryData(["auth", "me"], null);
    queryClient.clear();
  }

  return {
    user: user ?? null,
    isAuthenticated: !!user,
    isLoading,
    isFetching,
    clearAuth,
  };
}
