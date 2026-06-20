import { env } from "@config/env";
import { logger } from "@common/logger";
import {
  sendEmailVerificationMail,
  sendPasswordResetMail,
  sendWelcomeMail,
  sendWorkspaceInvitationMail,
} from "@common/utils/email.util";
import { emailQueue, EMAIL_JOBS } from "../queues/email.queue";
import { notificationsQueue, NOTIFICATION_JOBS } from "../queues/notifications.queue";
import type {
  MentionNotificationJob,
  PasswordResetEmailJob,
  VerificationEmailJob,
  WelcomeEmailJob,
  WorkspaceInviteEmailJob,
} from "../types/job.types";

function useSyncJobs(): boolean {
  return !env.JOBS_ENABLED || env.NODE_ENV === "test";
}

function skipEmailInTests(): boolean {
  return env.NODE_ENV === "test";
}

async function runSyncJob(task: () => Promise<void>): Promise<void> {
  try {
    await task();
  } catch (err) {
    // Tests and local dev should not fail API requests when SMTP is unavailable.
    logger.error({ err }, "Background job failed in sync mode");
  }
}

export async function enqueueVerificationEmail(data: VerificationEmailJob): Promise<void> {
  if (skipEmailInTests()) return;
  if (useSyncJobs()) {
    await runSyncJob(() => sendEmailVerificationMail(data.to, data.name, data.token));
    return;
  }
  await emailQueue.add(EMAIL_JOBS.VERIFICATION, data);
}

export async function enqueuePasswordResetEmail(data: PasswordResetEmailJob): Promise<void> {
  if (skipEmailInTests()) return;
  if (useSyncJobs()) {
    await runSyncJob(() => sendPasswordResetMail(data.to, data.name, data.token));
    return;
  }
  await emailQueue.add(EMAIL_JOBS.PASSWORD_RESET, data);
}

export async function enqueueWelcomeEmail(data: WelcomeEmailJob): Promise<void> {
  if (skipEmailInTests()) return;
  if (useSyncJobs()) {
    await runSyncJob(() => sendWelcomeMail(data.to, data.name));
    return;
  }
  await emailQueue.add(EMAIL_JOBS.WELCOME, data);
}

export async function enqueueWorkspaceInviteEmail(data: WorkspaceInviteEmailJob): Promise<void> {
  if (skipEmailInTests()) return;
  if (useSyncJobs()) {
    await runSyncJob(() =>
      sendWorkspaceInvitationMail(
        data.to,
        data.inviterName,
        data.workspaceName,
        data.role,
        data.token,
      ),
    );
    return;
  }
  await emailQueue.add(EMAIL_JOBS.WORKSPACE_INVITE, data);
}

export async function enqueueMentionNotification(data: MentionNotificationJob): Promise<void> {
  if (useSyncJobs()) {
    const { notifyMention } = await import("@modules/notifications/notification.service");
    await notifyMention(data);
    return;
  }
  await notificationsQueue.add(NOTIFICATION_JOBS.MENTION, data);
}
