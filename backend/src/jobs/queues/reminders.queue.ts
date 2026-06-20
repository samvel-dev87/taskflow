import { Queue } from "bullmq";
import { env } from "@config/env";
import { DEFAULT_JOB_OPTIONS, getBullMQConnection } from "./connection";
import { REMINDER_JOBS, REMINDERS_QUEUE_NAME } from "../types/job.types";

export const remindersQueue = new Queue(REMINDERS_QUEUE_NAME, {
  connection: getBullMQConnection(),
  defaultJobOptions: DEFAULT_JOB_OPTIONS,
});

export async function scheduleDueDateReminderScan(): Promise<void> {
  await remindersQueue.add(
    REMINDER_JOBS.SCAN_DUE_TASKS,
    {},
    {
      repeat: { pattern: env.DUE_REMINDER_CRON },
      jobId: "due-date-reminder-scan",
    },
  );
}

export { REMINDER_JOBS };
