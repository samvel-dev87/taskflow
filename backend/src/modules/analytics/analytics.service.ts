import { ForbiddenError, NotFoundError } from "@common/errors";
import { formatTicketKey } from "@common/utils/ticket-key.util";
import * as analyticsRepository from "./analytics.repository";
import type {
  DashboardAnalyticsDto,
  DashboardQuery,
  RecentActivityDto,
} from "./analytics.types";

function formatActivityMessage(
  action: string,
  userName: string | null,
  taskTitle: string | null,
  projectName: string | null,
): string {
  const actor = userName ?? "Someone";

  switch (action) {
    case "TASK_CREATED":
      return `${actor} created "${taskTitle ?? "a task"}"`;
    case "TASK_UPDATED":
      return `${actor} updated "${taskTitle ?? "a task"}"`;
    case "TASK_MOVED":
      return `${actor} moved "${taskTitle ?? "a task"}"`;
    case "TASK_DELETED":
      return `${actor} deleted "${taskTitle ?? "a task"}"`;
    case "COMMENT_CREATED":
      return `${actor} commented on "${taskTitle ?? "a task"}"`;
    case "COMMENT_UPDATED":
      return `${actor} edited a comment on "${taskTitle ?? "a task"}"`;
    case "COMMENT_DELETED":
      return `${actor} deleted a comment on "${taskTitle ?? "a task"}"`;
    case "PROJECT_CREATED":
      return `${actor} created project "${projectName ?? "Untitled"}"`;
    case "PROJECT_UPDATED":
      return `${actor} updated project "${projectName ?? "Untitled"}"`;
    case "MEMBER_ADDED":
      return `${actor} added a member to the workspace`;
    case "MEMBER_REMOVED":
      return `${actor} removed a member from the workspace`;
    case "INVITATION_SENT":
      return `${actor} sent a workspace invitation`;
    case "INVITATION_ACCEPTED":
      return `${actor} accepted a workspace invitation`;
    case "WORKSPACE_CREATED":
      return `${actor} created the workspace`;
    default:
      return `${actor} performed ${action.toLowerCase().replace(/_/g, " ")}`;
  }
}

export async function getDashboardAnalytics(
  userId: string,
  query: DashboardQuery,
): Promise<DashboardAnalyticsDto> {
  let workspaceIds: string[];
  let workspaceId: string | null = null;
  let workspaceName: string | null = null;

  if (query.workspaceId) {
    const isMember = await analyticsRepository.isWorkspaceMember(query.workspaceId, userId);
    if (!isMember) throw new ForbiddenError("You are not a member of this workspace");

    workspaceIds = [query.workspaceId];
    workspaceId = query.workspaceId;
    workspaceName = await analyticsRepository.findWorkspaceName(query.workspaceId);
    if (!workspaceName) throw new NotFoundError("Workspace not found");
  } else {
    workspaceIds = await analyticsRepository.getMemberWorkspaceIds(userId);
  }

  const STAT_TASK_LIMIT = 25;

  const [
    stats,
    memberCount,
    completedTasks,
    inProgressTasks,
    overdueTasks,
    members,
    recentTasks,
    activityLogs,
  ] = await Promise.all([
    analyticsRepository.countTaskStats(workspaceIds),
    analyticsRepository.countMembers(workspaceIds),
    analyticsRepository.findCompletedTasks(workspaceIds, STAT_TASK_LIMIT),
    analyticsRepository.findInProgressTasks(workspaceIds, STAT_TASK_LIMIT),
    analyticsRepository.findOverdueTasks(workspaceIds, STAT_TASK_LIMIT),
    analyticsRepository.findWorkspaceMembersList(workspaceIds),
    analyticsRepository.findRecentTasks(workspaceIds, 8),
    analyticsRepository.findRecentActivity(workspaceIds, 12),
  ]);

  const recentActivity: RecentActivityDto[] = activityLogs.map((log) => {
    const task = log.task
      ? {
          id: log.task.id,
          title: log.task.title,
          ticketNumber: log.task.ticketNumber,
          ticketKey: formatTicketKey(log.task.project.keyPrefix, log.task.ticketNumber),
        }
      : null;

    return {
      id: log.id,
      action: log.action,
      message: formatActivityMessage(
        log.action,
        log.user?.name ?? null,
        task?.ticketKey ?? task?.title ?? null,
        log.project?.name ?? null,
      ),
      createdAt: log.createdAt,
      user: log.user,
      project: log.project,
      task,
    };
  });

  const mapStatTask = (task: (typeof completedTasks)[number]) => ({
    ...task,
    ticketKey: formatTicketKey(task.project.keyPrefix, task.ticketNumber),
  });

  const recentTasksWithKeys = recentTasks.map(mapStatTask);

  return {
    workspaceId,
    workspaceName,
    stats: {
      completed: stats.completed,
      inProgress: stats.inProgress,
      overdue: stats.overdue,
      memberCount,
      totalTasks: stats.total,
    },
    statTasks: {
      completed: completedTasks.map(mapStatTask),
      inProgress: inProgressTasks.map(mapStatTask),
      overdue: overdueTasks.map(mapStatTask),
    },
    members,
    recentTasks: recentTasksWithKeys,
    recentActivity,
  };
}
