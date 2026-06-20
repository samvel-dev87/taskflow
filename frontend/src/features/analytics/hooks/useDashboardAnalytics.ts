import { useQuery } from "@tanstack/react-query";
import { analyticsApi } from "../api/analytics.api";

export function useDashboardAnalytics(workspaceId?: string | null) {
  return useQuery({
    queryKey: ["analytics", "dashboard", workspaceId ?? "all"],
    queryFn: () => analyticsApi.getDashboard(workspaceId ?? undefined),
  });
}
