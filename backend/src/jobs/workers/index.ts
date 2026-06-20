import { Worker } from "bullmq";
import { logger } from "@common/logger";
import { env } from "@config/env";
import { getBullMQConnection } from "../queues/connection";
import {
  EMAIL_QUEUE_NAME,
  NOTIFICATION_JOBS,
  NOTIFICATIONS_QUEUE_NAME,
  REMINDER_JOBS,
  REMINDERS_QUEUE_NAME,
} from "../types/job.types";
import { processEmailJob } from "../processors/email.processor";
import {
  processDueDateReminderScan,
  processMentionNotification,
} from "../processors/reminders.processor";
import { scheduleDueDateReminderScan } from "../queues/reminders.queue";
import type { MentionNotificationJob } from "../types/job.types";

const workers: Worker[] = [];

export async function startWorkers(): Promise<void> {
  if (!env.JOBS_ENABLED || env.NODE_ENV === "test") {
    logger.info("Background job workers disabled");
    return;
  }

  const emailWorker = new Worker(
    EMAIL_QUEUE_NAME,
    async (job) => {
      await processEmailJob(job.name, job.data);
    },
    { connection: getBullMQConnection() },
  );

  emailWorker.on("failed", (job, err) => {
    logger.error({ err, jobId: job?.id, jobName: job?.name }, "Email job failed");
  });

  const remindersWorker = new Worker(
    REMINDERS_QUEUE_NAME,
    async (job) => {
      if (job.name === REMINDER_JOBS.SCAN_DUE_TASKS) {
        await processDueDateReminderScan();
      }
    },
    { connection: getBullMQConnection() },
  );

  remindersWorker.on("failed", (job, err) => {
    logger.error({ err, jobId: job?.id, jobName: job?.name }, "Reminder job failed");
  });

  const notificationsWorker = new Worker(
    NOTIFICATIONS_QUEUE_NAME,
    async (job) => {
      if (job.name === NOTIFICATION_JOBS.MENTION) {
        await processMentionNotification(job.data as MentionNotificationJob);
      }
    },
    { connection: getBullMQConnection() },
  );

  notificationsWorker.on("failed", (job, err) => {
    logger.error({ err, jobId: job?.id, jobName: job?.name }, "Notification job failed");
  });

  workers.push(emailWorker, remindersWorker, notificationsWorker);

  await scheduleDueDateReminderScan();
  logger.info("Background job workers started");
}

export async function stopWorkers(): Promise<void> {
  await Promise.all(workers.map((worker) => worker.close()));
  workers.length = 0;
  logger.info("Background job workers stopped");
}
