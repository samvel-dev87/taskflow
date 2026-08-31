import { apiClient } from "@api/axios";
import type { ApiSuccessResponse } from "@api/types";

export interface DashboardStats {
  completed: number;
  inProgress: number;
  overdue: number;
  memberCount: number;
  totalTasks: number;
}

export interface StatTask {
  id: string;
  ticketNumber: number;
  ticketKey: string;
  title: string;
  priority: string;
  dueDate: string | null;
  updatedAt: string;
  column: { name: string; color: string; isDone: boolean };
  project: { id: string; name: string; workspaceId: string; keyPrefix: string };
}

export interface DashboardMember {
  id: string;
  role: string;
  joinedAt: string;
  user: { id: string; name: string; email: string; avatarUrl: string | null };
}

export interface DashboardStatTasks {
  completed: StatTask[];
  inProgress: StatTask[];
  overdue: StatTask[];
}

export interface RecentTask {
  id: string;
  ticketNumber: number;
  ticketKey: string;
  title: string;
  priority: string;
  updatedAt: string;
  column: { name: string; color: string; isDone: boolean };
  project: { id: string; name: string; workspaceId: string; keyPrefix: string };
}

export interface RecentActivity {
  id: string;
  action: string;
  message: string;
  createdAt: string;
  user: { id: string; name: string; avatarUrl: string | null } | null;
  project: { id: string; name: string } | null;
  task: { id: string; title: string; ticketNumber: number; ticketKey: string } | null;
}

export interface DashboardAnalytics {
  workspaceId: string | null;
  workspaceName: string | null;
  stats: DashboardStats;
  statTasks: DashboardStatTasks;
  members: DashboardMember[];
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
