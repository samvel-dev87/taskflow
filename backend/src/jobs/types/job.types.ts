export const EMAIL_QUEUE_NAME = "email" as const;
export const REMINDERS_QUEUE_NAME = "reminders" as const;
export const NOTIFICATIONS_QUEUE_NAME = "notifications" as const;

export const EMAIL_JOBS = {
  VERIFICATION: "verification",
  PASSWORD_RESET: "password-reset",
  WELCOME: "welcome",
  WORKSPACE_INVITE: "workspace-invite",
} as const;

export const REMINDER_JOBS = {
  SCAN_DUE_TASKS: "scan-due-tasks",
} as const;

export const NOTIFICATION_JOBS = {
  MENTION: "mention",
} as const;

export interface VerificationEmailJob {
  to: string;
  name: string;
  token: string;
}

export interface PasswordResetEmailJob {
  to: string;
  name: string;
  token: string;
}

export interface WelcomeEmailJob {
  to: string;
  name: string;
}

export interface WorkspaceInviteEmailJob {
  to: string;
  inviterName: string;
  workspaceName: string;
  role: string;
  token: string;
}

export interface MentionNotificationJob {
  userId: string;
  actorId: string;
  actorName: string;
  taskId: string;
  taskTitle: string;
  workspaceId: string;
  projectId: string;
  commentId: string;
}
