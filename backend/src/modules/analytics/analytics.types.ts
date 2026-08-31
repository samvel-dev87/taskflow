export interface DashboardStatsDto {
  completed: number;
  inProgress: number;
  overdue: number;
  memberCount: number;
  totalTasks: number;
}

export interface RecentTaskDto {
  id: string;
  ticketNumber: number;
  ticketKey: string;
  title: string;
  priority: string;
  updatedAt: Date;
  column: { name: string; color: string; isDone: boolean };
  project: { id: string; name: string; workspaceId: string; keyPrefix: string };
}

export interface StatTaskDto {
  id: string;
  ticketNumber: number;
  ticketKey: string;
  title: string;
  priority: string;
  dueDate: Date | null;
  updatedAt: Date;
  column: { name: string; color: string; isDone: boolean };
  project: { id: string; name: string; workspaceId: string; keyPrefix: string };
}

export interface DashboardMemberDto {
  id: string;
  role: string;
  joinedAt: Date;
  user: { id: string; name: string; email: string; avatarUrl: string | null };
}

export interface DashboardStatTasksDto {
  completed: StatTaskDto[];
  inProgress: StatTaskDto[];
  overdue: StatTaskDto[];
}

export interface RecentActivityDto {
  id: string;
  action: string;
  message: string;
  createdAt: Date;
  user: { id: string; name: string; avatarUrl: string | null } | null;
  project: { id: string; name: string } | null;
  task: { id: string; title: string; ticketNumber: number; ticketKey: string } | null;
}

export interface DashboardAnalyticsDto {
  workspaceId: string | null;
  workspaceName: string | null;
  stats: DashboardStatsDto;
  statTasks: DashboardStatTasksDto;
  members: DashboardMemberDto[];
  recentTasks: RecentTaskDto[];
  recentActivity: RecentActivityDto[];
}

export interface DashboardQuery {
  workspaceId?: string;
}
