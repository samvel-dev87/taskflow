import request from "supertest";
import { Role } from "@prisma/client";
import { createApp } from "../../app";
import { prisma } from "@config/database";

const app = createApp();
const AUTH = "/api/v1/auth";
const WORKSPACES = "/api/v1/workspaces";
const TASKS = "/api/v1/tasks";
const COMMENTS = "/api/v1/comments";

function extractCookies(setCookieHeader: string | string[] | undefined): string {
  if (!setCookieHeader) return "";
  const cookies = Array.isArray(setCookieHeader) ? setCookieHeader : [setCookieHeader];
  return cookies.map((c) => c.split(";")[0]).join("; ");
}

describe("Comments API", () => {
  const owner = {
    name: "Comment Owner",
    email: `comment-owner-${Date.now()}@example.com`,
    password: "Password1",
  };

  const member = {
    name: "Comment Member",
    email: `comment-member-${Date.now()}@example.com`,
    password: "Password1",
  };

  let ownerCookies = "";
  let memberCookies = "";
  let workspaceId = "";
  let projectId = "";
  let taskId = "";
  let commentId = "";

  beforeAll(async () => {
    const ownerRes = await request(app).post(`${AUTH}/register`).send(owner);
    ownerCookies = extractCookies(ownerRes.headers["set-cookie"]);

    const memberRes = await request(app).post(`${AUTH}/register`).send(member);
    memberCookies = extractCookies(memberRes.headers["set-cookie"]);

    const wsRes = await request(app)
      .post(WORKSPACES)
      .set("Cookie", ownerCookies)
      .send({ name: "Comments Workspace" })
      .expect(201);
    workspaceId = wsRes.body.data.workspace.id;

    await request(app)
      .post(`${WORKSPACES}/${workspaceId}/members`)
      .set("Cookie", ownerCookies)
      .send({ email: member.email, role: Role.MEMBER })
      .expect(201);

    const projectRes = await request(app)
      .post(`${WORKSPACES}/${workspaceId}/projects`)
      .set("Cookie", ownerCookies)
      .send({ name: "Comments Project", keyPrefix: "CP" })
      .expect(201);
    projectId = projectRes.body.data.project.id;

    const taskRes = await request(app)
      .post(`${WORKSPACES}/${workspaceId}/projects/${projectId}/tasks`)
      .set("Cookie", ownerCookies)
      .send({ title: "Task with comments" })
      .expect(201);
    taskId = taskRes.body.data.task.id;
  });

  afterAll(async () => {
    if (workspaceId) {
      await prisma.activityLog.deleteMany({ where: { workspaceId } });
      await prisma.comment.deleteMany({ where: { task: { projectId } } });
      await prisma.task.deleteMany({ where: { projectId } });
      await prisma.project.deleteMany({ where: { workspaceId } });
      await prisma.notification.deleteMany({
        where: { user: { email: { in: [owner.email, member.email] } } },
      });
      await prisma.workspaceMember.deleteMany({ where: { workspaceId } });
      await prisma.workspace.deleteMany({ where: { id: workspaceId } });
    }
    await prisma.refreshToken.deleteMany({
      where: { user: { email: { in: [owner.email, member.email] } } },
    });
    await prisma.user.deleteMany({ where: { email: { in: [owner.email, member.email] } } });
    await prisma.$disconnect();
  });

  it("creates a comment on a task", async () => {
    const res = await request(app)
      .post(`${TASKS}/${taskId}/comments`)
      .set("Cookie", ownerCookies)
      .send({ content: "Looks good to me!" })
      .expect(201);

    expect(res.body.data.comment.content).toBe("Looks good to me!");
    expect(res.body.data.comment.isEdited).toBe(false);
    commentId = res.body.data.comment.id;
  });

  it("creates MENTION notification when user is @mentioned", async () => {
    await request(app)
      .post(`${TASKS}/${taskId}/comments`)
      .set("Cookie", ownerCookies)
      .send({ content: `@${member.name} please review this` })
      .expect(201);

    const memberUser = await prisma.user.findUnique({ where: { email: member.email } });
    const mention = await prisma.notification.findFirst({
      where: { userId: memberUser!.id, type: "MENTION" },
    });

    expect(mention).not.toBeNull();
    expect(mention?.message).toContain("mentioned you");
  });

  it("lists comments for a task", async () => {
    const res = await request(app)
      .get(`${TASKS}/${taskId}/comments`)
      .set("Cookie", memberCookies)
      .expect(200);

    expect(res.body.data.items.length).toBeGreaterThanOrEqual(1);
  });

  it("updates own comment", async () => {
    const res = await request(app)
      .patch(`${COMMENTS}/${commentId}`)
      .set("Cookie", ownerCookies)
      .send({ content: "Looks great to me!" })
      .expect(200);

    expect(res.body.data.comment.content).toBe("Looks great to me!");
    expect(res.body.data.comment.isEdited).toBe(true);
  });

  it("rejects editing another user's comment", async () => {
    await request(app)
      .patch(`${COMMENTS}/${commentId}`)
      .set("Cookie", memberCookies)
      .send({ content: "Hacked comment" })
      .expect(403);
  });

  it("deletes own comment", async () => {
    await request(app).delete(`${COMMENTS}/${commentId}`).set("Cookie", ownerCookies).expect(204);

    const res = await request(app)
      .get(`${TASKS}/${taskId}/comments`)
      .set("Cookie", ownerCookies)
      .expect(200);

    expect(res.body.data.items.length).toBe(1);
  });
});
