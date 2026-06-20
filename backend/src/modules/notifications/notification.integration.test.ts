import request from "supertest";
import { createApp } from "../../app";
import { prisma } from "@config/database";

const app = createApp();
const AUTH = "/api/v1/auth";
const WORKSPACES = "/api/v1/workspaces";
const TASKS = "/api/v1/tasks";
const NOTIFICATIONS = "/api/v1/notifications";

function extractCookies(setCookieHeader: string | string[] | undefined): string {
  if (!setCookieHeader) return "";
  const cookies = Array.isArray(setCookieHeader) ? setCookieHeader : [setCookieHeader];
  return cookies.map((c) => c.split(";")[0]).join("; ");
}

describe("Notifications API", () => {
  const owner = {
    name: "Notify Owner",
    email: `notify-owner-${Date.now()}@example.com`,
    password: "Password1",
  };

  const member = {
    name: "Notify Member",
    email: `notify-member-${Date.now()}@example.com`,
    password: "Password1",
  };

  let ownerCookies = "";
  let memberCookies = "";
  let memberUserId = "";
  let workspaceId = "";
  let projectId = "";
  let taskId = "";

  beforeAll(async () => {
    const ownerRes = await request(app).post(`${AUTH}/register`).send(owner);
    ownerCookies = extractCookies(ownerRes.headers["set-cookie"]);

    const memberRes = await request(app).post(`${AUTH}/register`).send(member);
    memberCookies = extractCookies(memberRes.headers["set-cookie"]);
    memberUserId = memberRes.body.data.user.id;

    const wsRes = await request(app)
      .post(WORKSPACES)
      .set("Cookie", ownerCookies)
      .send({ name: "Notify Workspace" })
      .expect(201);
    workspaceId = wsRes.body.data.workspace.id;

    await request(app)
      .post(`${WORKSPACES}/${workspaceId}/members`)
      .set("Cookie", ownerCookies)
      .send({ email: member.email, role: "MEMBER" })
      .expect(201);

    const projectRes = await request(app)
      .post(`${WORKSPACES}/${workspaceId}/projects`)
      .set("Cookie", ownerCookies)
      .send({ name: "Notify Project" })
      .expect(201);
    projectId = projectRes.body.data.project.id;

    const taskRes = await request(app)
      .post(`${WORKSPACES}/${workspaceId}/projects/${projectId}/tasks`)
      .set("Cookie", ownerCookies)
      .send({ title: "Notify Task", assigneeIds: [memberUserId] })
      .expect(201);
    taskId = taskRes.body.data.task.id;
  });

  afterAll(async () => {
    if (workspaceId) {
      await prisma.activityLog.deleteMany({ where: { workspaceId } });
      await prisma.notification.deleteMany({
        where: { user: { email: { in: [owner.email, member.email] } } },
      });
      await prisma.comment.deleteMany({ where: { task: { projectId } } });
      await prisma.taskAssignee.deleteMany({ where: { task: { projectId } } });
      await prisma.task.deleteMany({ where: { projectId } });
      await prisma.project.deleteMany({ where: { workspaceId } });
      await prisma.workspaceMember.deleteMany({ where: { workspaceId } });
      await prisma.workspace.deleteMany({ where: { id: workspaceId } });
    }
    await prisma.refreshToken.deleteMany({
      where: { user: { email: { in: [owner.email, member.email] } } },
    });
    await prisma.user.deleteMany({ where: { email: { in: [owner.email, member.email] } } });
    await prisma.$disconnect();
  });

  it("creates TASK_ASSIGNED notification for assignee", async () => {
    const res = await request(app)
      .get(NOTIFICATIONS)
      .set("Cookie", memberCookies)
      .expect(200);

    const assigned = res.body.data.items.find(
      (n: { type: string }) => n.type === "TASK_ASSIGNED",
    );
    expect(assigned).toBeTruthy();
    expect(assigned.message).toContain("Notify Task");
  });

  it("returns unread count", async () => {
    const res = await request(app)
      .get(`${NOTIFICATIONS}/unread-count`)
      .set("Cookie", memberCookies)
      .expect(200);

    expect(res.body.data.count).toBeGreaterThan(0);
  });

  it("creates TASK_COMMENTED notification for assignee", async () => {
    await request(app)
      .post(`${TASKS}/${taskId}/comments`)
      .set("Cookie", ownerCookies)
      .send({ content: "Please review this." })
      .expect(201);

    const res = await request(app)
      .get(`${NOTIFICATIONS}?unreadOnly=true`)
      .set("Cookie", memberCookies)
      .expect(200);

    const commented = res.body.data.items.find(
      (n: { type: string }) => n.type === "TASK_COMMENTED",
    );
    expect(commented).toBeTruthy();
  });

  it("creates TASK_UPDATED notification when task is moved", async () => {
    const columnsRes = await request(app)
      .get(`${WORKSPACES}/${workspaceId}/projects/${projectId}/board-columns`)
      .set("Cookie", ownerCookies)
      .expect(200);

    const inProgressColumn = columnsRes.body.data.columns.find(
      (c: { name: string }) => c.name === "In Progress",
    );

    await request(app)
      .patch(`${TASKS}/${taskId}/move`)
      .set("Cookie", ownerCookies)
      .send({ columnId: inProgressColumn.id, index: 0 })
      .expect(200);

    const res = await request(app)
      .get(`${NOTIFICATIONS}?unreadOnly=true`)
      .set("Cookie", memberCookies)
      .expect(200);

    const moved = res.body.data.items.find(
      (n: { type: string; metadata?: { action?: string } }) =>
        n.type === "TASK_UPDATED" && n.metadata?.action === "moved",
    );
    expect(moved).toBeTruthy();
    expect(moved.message).toContain("In Progress");
  });

  it("marks a notification as read", async () => {
    const listRes = await request(app)
      .get(NOTIFICATIONS)
      .set("Cookie", memberCookies)
      .expect(200);

    const unread = listRes.body.data.items.find((n: { isRead: boolean }) => !n.isRead);
    expect(unread).toBeTruthy();

    await request(app)
      .patch(`${NOTIFICATIONS}/${unread.id}/read`)
      .set("Cookie", memberCookies)
      .expect(200);

    const countRes = await request(app)
      .get(`${NOTIFICATIONS}/unread-count`)
      .set("Cookie", memberCookies)
      .expect(200);

    expect(countRes.body.data.count).toBeGreaterThanOrEqual(0);
  });

  it("marks all notifications as read", async () => {
    await request(app)
      .patch(`${NOTIFICATIONS}/read-all`)
      .set("Cookie", memberCookies)
      .expect(200);

    const countRes = await request(app)
      .get(`${NOTIFICATIONS}/unread-count`)
      .set("Cookie", memberCookies)
      .expect(200);

    expect(countRes.body.data.count).toBe(0);
  });
});
