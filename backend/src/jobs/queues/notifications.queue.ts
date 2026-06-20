import { Queue } from "bullmq";
import { DEFAULT_JOB_OPTIONS, getBullMQConnection } from "./connection";
import { NOTIFICATION_JOBS, NOTIFICATIONS_QUEUE_NAME } from "../types/job.types";

export const notificationsQueue = new Queue(NOTIFICATIONS_QUEUE_NAME, {
  connection: getBullMQConnection(),
  defaultJobOptions: DEFAULT_JOB_OPTIONS,
});

export { NOTIFICATION_JOBS };
