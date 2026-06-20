import { Queue } from "bullmq";
import { DEFAULT_JOB_OPTIONS, getBullMQConnection } from "./connection";
import { EMAIL_JOBS, EMAIL_QUEUE_NAME } from "../types/job.types";

export const emailQueue = new Queue(EMAIL_QUEUE_NAME, {
  connection: getBullMQConnection(),
  defaultJobOptions: DEFAULT_JOB_OPTIONS,
});

export { EMAIL_JOBS };
