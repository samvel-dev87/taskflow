import request from "supertest";
import { Role } from "@prisma/client";
import { createApp } from "../../app";
import { prisma } from "@config/database";

const app = createApp();
const AUTH = "/api/v1/auth";
const WORKSPACES = "/api/v1/workspaces";
const TASKS = "/api/v1/tasks";
const ATTACHMENTS = "/api/v1/attachments";

function extractCookies(setCookieHeader: string | string[] | undefined): string {
  if (!setCookieHeader) return "";
  const cookies = Array.isArray(setCookieHeader) ? setCookieHeader : [setCookieHeader];
  return cookies.map((c) => c.split(";")[0]).join("; ");
}

describe("Attachments API", () => {
  const owner = {
    name: "Attachment Owner",
    email: `attachment-owner-${Date.now()}@example.com`,
    password: "Password1",
  };

  const viewer = {
    name: "Attachment Viewer",
    email: `attachment-viewer-${Date.now()}@example.com`,
    password: "Password1",
  };

  let ownerCookies = "";
  let viewerCookies = "";
  let workspaceId = "";
  let projectId = "";
  let taskId = "";
  let attachmentId = "";

  beforeAll(async () => {
    const ownerRes = await request(app).post(`${AUTH}/register`).send(owner);
    ownerCookies = extractCookies(ownerRes.headers["set-cookie"]);

    const viewerRes = await request(app).post(`${AUTH}/register`).send(viewer);
    viewerCookies = extractCookies(viewerRes.headers["set-cookie"]);

    const wsRes = await request(app)
      .post(WORKSPACES)
      .set("Cookie", ownerCookies)
      .send({ name: "Attachments Workspace" })
      .expect(201);
    workspaceId = wsRes.body.data.workspace.id;

    await request(app)
      .post(`${WORKSPACES}/${workspaceId}/members`)
      .set("Cookie", ownerCookies)
      .send({ email: viewer.email, role: Role.VIEWER })
      .expect(201);

    const projectRes = await request(app)
      .post(`${WORKSPACES}/${workspaceId}/projects`)
      .set("Cookie", ownerCookies)
      .send({ name: "Attachments Project", keyPrefix: "AT" })
      .expect(201);
    projectId = projectRes.body.data.project.id;

    const taskRes = await request(app)
      .post(`${WORKSPACES}/${workspaceId}/projects/${projectId}/tasks`)
      .set("Cookie", ownerCookies)
      .send({ title: "Task with attachments" })
      .expect(201);
    taskId = taskRes.body.data.task.id;
  });

  afterAll(async () => {
    if (workspaceId) {
      await prisma.activityLog.deleteMany({ where: { workspaceId } });
      await prisma.attachment.deleteMany({ where: { task: { projectId } } });
      await prisma.comment.deleteMany({ where: { task: { projectId } } });
      await prisma.task.deleteMany({ where: { projectId } });
      await prisma.project.deleteMany({ where: { workspaceId } });
      await prisma.notification.deleteMany({
        where: { user: { email: { in: [owner.email, viewer.email] } } },
      });
      await prisma.workspaceMember.deleteMany({ where: { workspaceId } });
      await prisma.workspace.deleteMany({ where: { id: workspaceId } });
    }
    await prisma.refreshToken.deleteMany({
      where: { user: { email: { in: [owner.email, viewer.email] } } },
    });
    await prisma.user.deleteMany({ where: { email: { in: [owner.email, viewer.email] } } });
    await prisma.$disconnect();
  });

  it("uploads an attachment", async () => {
    const res = await request(app)
      .post(`${TASKS}/${taskId}/attachments`)
      .set("Cookie", ownerCookies)
      .attach("file", Buffer.from("hello attachment"), "notes.txt")
      .expect(201);

    expect(res.body.data.attachment.fileName).toBe("notes.txt");
    expect(res.body.data.attachment.mimeType).toBe("text/plain");
    expect(res.body.data.attachment.fileUrl).toBeTruthy();
    attachmentId = res.body.data.attachment.id;
  });

  it("lists attachments for a task", async () => {
    const res = await request(app)
      .get(`${TASKS}/${taskId}/attachments`)
      .set("Cookie", viewerCookies)
      .expect(200);

    expect(res.body.data.items.length).toBe(1);
    expect(res.body.data.items[0].fileName).toBe("notes.txt");
  });

  it("rejects upload from VIEWER", async () => {
    await request(app)
      .post(`${TASKS}/${taskId}/attachments`)
      .set("Cookie", viewerCookies)
      .attach("file", Buffer.from("blocked"), "blocked.txt")
      .expect(403);
  });

  it("rejects deleting another user's attachment", async () => {
    await request(app)
      .delete(`${ATTACHMENTS}/${attachmentId}`)
      .set("Cookie", viewerCookies)
      .expect(403);
  });

  it("deletes own attachment", async () => {
    await request(app)
      .delete(`${ATTACHMENTS}/${attachmentId}`)
      .set("Cookie", ownerCookies)
      .expect(204);

    const res = await request(app)
      .get(`${TASKS}/${taskId}/attachments`)
      .set("Cookie", ownerCookies)
      .expect(200);

    expect(res.body.data.items.length).toBe(0);
  });
});
