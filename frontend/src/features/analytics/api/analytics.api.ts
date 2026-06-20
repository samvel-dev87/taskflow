import { apiClient } from "@api/axios";
import type { ApiSuccessResponse } from "@api/types";

export interface DashboardStats {
  completed: number;
  inProgress: number;
  overdue: number;
  memberCount: number;
  totalTasks: number;
}

export interface RecentTask {
  id: string;
  title: string;
  priority: string;
  updatedAt: string;
  column: { name: string; color: string; isDone: boolean };
  project: { id: string; name: string; workspaceId: string };
}

export interface RecentActivity {
  id: string;
  action: string;
  message: string;
  createdAt: string;
  user: { id: string; name: string; avatarUrl: string | null } | null;
  project: { id: string; name: string } | null;
  task: { id: string; title: string } | null;
}

export interface DashboardAnalytics {
  workspaceId: string | null;
  workspaceName: string | null;
  stats: DashboardStats;
  recentTasks: RecentTask[];
  recentActivity: RecentActivity[];
}

export const analyticsApi = {
  getDashboard(workspaceId?: string): Promise<DashboardAnalytics> {
    return apiClient
      .get<ApiSuccessResponse<{ analytics: DashboardAnalytics }>>("/analytics/dashboard", {
        params: workspaceId ? { workspaceId } : undefined,
      })
      .then((r) => r.data.data.analytics);
  },
};
