import request from "supertest";
import { createApp } from "../../app";
import { prisma } from "@config/database";

const app = createApp();
const AUTH = "/api/v1/auth";
const WORKSPACES = "/api/v1/workspaces";
const ANALYTICS = "/api/v1/analytics/dashboard";

function extractCookies(setCookieHeader: string | string[] | undefined): string {
  if (!setCookieHeader) return "";
  const cookies = Array.isArray(setCookieHeader) ? setCookieHeader : [setCookieHeader];
  return cookies.map((c) => c.split(";")[0]).join("; ");
}

describe("Analytics API", () => {
  const owner = {
    name: "Analytics Owner",
    email: `analytics-owner-${Date.now()}@example.com`,
    password: "Password1",
  };

  let ownerCookies = "";
  let workspaceId = "";
  let projectId = "";
  let doneColumnId = "";
  let todoColumnId = "";

  beforeAll(async () => {
    const ownerRes = await request(app).post(`${AUTH}/register`).send(owner);
    ownerCookies = extractCookies(ownerRes.headers["set-cookie"]);

    const wsRes = await request(app)
      .post(WORKSPACES)
      .set("Cookie", ownerCookies)
      .send({ name: "Analytics Workspace" })
      .expect(201);
    workspaceId = wsRes.body.data.workspace.id;

    const projectRes = await request(app)
      .post(`${WORKSPACES}/${workspaceId}/projects`)
      .set("Cookie", ownerCookies)
      .send({ name: "Analytics Project", keyPrefix: "AN" })
      .expect(201);
    projectId = projectRes.body.data.project.id;

    const columns = await prisma.projectBoardColumn.findMany({
      where: { projectId },
      orderBy: { position: "asc" },
    });
    todoColumnId = columns.find((c) => !c.isDone)!.id;
    doneColumnId = columns.find((c) => c.isDone)!.id;

    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);

    await prisma.task.createMany({
      data: [
        {
          title: "Done task",
          projectId,
          ticketNumber: 1,
          createdById: ownerRes.body.data.user.id,
          columnId: doneColumnId,
          position: 1000,
        },
        {
          title: "Active task",
          projectId,
          ticketNumber: 2,
          createdById: ownerRes.body.data.user.id,
          columnId: todoColumnId,
          position: 2000,
        },
        {
          title: "Overdue task",
          projectId,
          ticketNumber: 3,
          createdById: ownerRes.body.data.user.id,
          columnId: todoColumnId,
          position: 3000,
          dueDate: yesterday,
        },
      ],
    });
  });

  afterAll(async () => {
    if (workspaceId) {
      await prisma.activityLog.deleteMany({ where: { workspaceId } });
      await prisma.task.deleteMany({ where: { projectId } });
      await prisma.projectBoardColumn.deleteMany({ where: { projectId } });
      await prisma.project.deleteMany({ where: { workspaceId } });
      await prisma.workspaceMember.deleteMany({ where: { workspaceId } });
      await prisma.workspace.deleteMany({ where: { id: workspaceId } });
    }
    await prisma.refreshToken.deleteMany({ where: { user: { email: owner.email } } });
    await prisma.user.deleteMany({ where: { email: owner.email } });
    await prisma.$disconnect();
  });

  it("GET /analytics/dashboard returns workspace stats", async () => {
    const res = await request(app)
      .get(`${ANALYTICS}?workspaceId=${workspaceId}`)
      .set("Cookie", ownerCookies)
      .expect(200);

    expect(res.body.data.analytics.stats.completed).toBe(1);
    expect(res.body.data.analytics.stats.inProgress).toBe(2);
    expect(res.body.data.analytics.stats.overdue).toBe(1);
    expect(res.body.data.analytics.stats.totalTasks).toBe(3);
    expect(res.body.data.analytics.stats.memberCount).toBe(1);
    expect(res.body.data.analytics.recentTasks.length).toBeGreaterThanOrEqual(3);
  });

  it("GET /analytics/dashboard without workspaceId aggregates all workspaces", async () => {
    const res = await request(app).get(ANALYTICS).set("Cookie", ownerCookies).expect(200);

    expect(res.body.data.analytics.stats.totalTasks).toBeGreaterThanOrEqual(3);
    expect(res.body.data.analytics.workspaceId).toBeNull();
  });

  it("rejects access to workspace user is not a member of", async () => {
    const outsider = {
      name: "Outsider",
      email: `analytics-outsider-${Date.now()}@example.com`,
      password: "Password1",
    };
    const outsiderRes = await request(app).post(`${AUTH}/register`).send(outsider);
    const outsiderCookies = extractCookies(outsiderRes.headers["set-cookie"]);

    await request(app)
      .get(`${ANALYTICS}?workspaceId=${workspaceId}`)
      .set("Cookie", outsiderCookies)
      .expect(403);

    await prisma.refreshToken.deleteMany({ where: { user: { email: outsider.email } } });
    await prisma.user.deleteMany({ where: { email: outsider.email } });
  });
});
