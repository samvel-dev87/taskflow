import { logger } from "@common/logger";
import * as notificationService from "@modules/notifications/notification.service";
import * as taskRepository from "@modules/tasks/task.repository";
import type { MentionNotificationJob } from "../types/job.types";

function dueDateKey(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export async function processDueDateReminderScan(): Promise<void> {
  const tasks = await taskRepository.findTasksDueSoon();
  let sent = 0;

  for (const task of tasks) {
    if (!task.dueDate) continue;

    const recipientIds = [
      ...new Set([
        task.createdById,
        ...(task.assigneeId ? [task.assigneeId] : []),
      ]),
    ];
    const key = dueDateKey(task.dueDate);

    for (const userId of recipientIds) {
      const created = await notificationService.notifyTaskDueSoon({
        userId,
        taskId: task.id,
        taskTitle: task.title,
        workspaceId: task.workspaceId,
        projectId: task.projectId,
        dueDate: task.dueDate,
        dueDateKey: key,
      });
      if (created) sent++;
    }
  }

  logger.info({ taskCount: tasks.length, notificationsSent: sent }, "Due date reminder scan completed");
}

export async function processMentionNotification(data: MentionNotificationJob): Promise<void> {
  await notificationService.notifyMention(data);
}
