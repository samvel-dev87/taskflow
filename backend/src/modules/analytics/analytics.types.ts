export interface DashboardStatsDto {
  completed: number;
  inProgress: number;
  overdue: number;
  memberCount: number;
  totalTasks: number;
}

export interface RecentTaskDto {
  id: string;
  title: string;
  priority: string;
  updatedAt: Date;
  column: { name: string; color: string; isDone: boolean };
  project: { id: string; name: string; workspaceId: string };
}

export interface RecentActivityDto {
  id: string;
  action: string;
  message: string;
  createdAt: Date;
  user: { id: string; name: string; avatarUrl: string | null } | null;
  project: { id: string; name: string } | null;
  task: { id: string; title: string } | null;
}

export interface DashboardAnalyticsDto {
  workspaceId: string | null;
  workspaceName: string | null;
  stats: DashboardStatsDto;
  recentTasks: RecentTaskDto[];
  recentActivity: RecentActivityDto[];
}

export interface DashboardQuery {
  workspaceId?: string;
}
