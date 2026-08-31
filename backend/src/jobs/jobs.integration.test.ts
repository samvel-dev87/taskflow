import { prisma } from "@config/database";
import * as notificationService from "@modules/notifications/notification.service";
import { processDueDateReminderScan } from "@jobs/processors/reminders.processor";

describe("Due date reminder jobs", () => {
  const ownerEmail = `due-reminder-${Date.now()}@example.com`;

  let userId = "";
  let workspaceId = "";
  let projectId = "";
  let columnId = "";
  let taskId = "";

  beforeAll(async () => {
    const user = await prisma.user.create({
      data: {
        name: "Due Reminder User",
        email: ownerEmail,
        password: "hashed",
        isEmailVerified: true,
      },
    });
    userId = user.id;

    const workspace = await prisma.workspace.create({
      data: {
        name: "Due Reminder WS",
        slug: `due-reminder-${Date.now()}`,
        ownerId: userId,
        members: { create: { userId, role: "OWNER" } },
      },
    });
    workspaceId = workspace.id;

    const project = await prisma.project.create({
      data: {
        name: "Due Reminder Project",
        keyPrefix: "DR",
        workspaceId,
      },
    });
    projectId = project.id;

    const column = await prisma.projectBoardColumn.create({
      data: {
        projectId,
        name: "Todo",
        color: "#6366f1",
        position: 0,
        isDone: false,
      },
    });
    columnId = column.id;

    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    tomorrow.setHours(12, 0, 0, 0);

    const task = await prisma.task.create({
      data: {
        title: "Due tomorrow task",
        projectId,
        ticketNumber: 1,
        createdById: userId,
        columnId,
        dueDate: tomorrow,
        position: 1000,
      },
    });
    taskId = task.id;
  });

  afterAll(async () => {
    await prisma.notification.deleteMany({ where: { userId } });
    await prisma.task.deleteMany({ where: { projectId } });
    await prisma.projectBoardColumn.deleteMany({ where: { projectId } });
    await prisma.project.deleteMany({ where: { workspaceId } });
    await prisma.workspaceMember.deleteMany({ where: { workspaceId } });
    await prisma.workspace.deleteMany({ where: { id: workspaceId } });
    await prisma.user.deleteMany({ where: { id: userId } });
  });

  it("creates TASK_DUE_SOON notification on scan", async () => {
    await processDueDateReminderScan();

    const notifications = await prisma.notification.findMany({
      where: { userId, type: "TASK_DUE_SOON" },
    });

    expect(notifications.length).toBeGreaterThanOrEqual(1);
    expect(notifications[0]?.metadata).toMatchObject({ taskId });
  });

  it("does not duplicate TASK_DUE_SOON for same due date", async () => {
    const before = await prisma.notification.count({
      where: { userId, type: "TASK_DUE_SOON" },
    });

    await processDueDateReminderScan();

    const after = await prisma.notification.count({
      where: { userId, type: "TASK_DUE_SOON" },
    });

    expect(after).toBe(before);
  });

  it("notifyTaskDueSoon returns false when duplicate", async () => {
    const task = await prisma.task.findUniqueOrThrow({ where: { id: taskId } });
    const dueDateKey = task.dueDate!.toISOString().slice(0, 10);

    const created = await notificationService.notifyTaskDueSoon({
      userId,
      taskId,
      taskTitle: task.title,
      workspaceId,
      projectId,
      dueDate: task.dueDate!,
      dueDateKey,
    });

    expect(created).toBe(false);
  });
});
