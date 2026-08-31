import request from "supertest";
import { Role } from "@prisma/client";
import { createApp } from "../../app";
import { prisma } from "@config/database";

const app = createApp();
const AUTH = "/api/v1/auth";
const WORKSPACES = "/api/v1/workspaces";

function extractCookies(setCookieHeader: string | string[] | undefined): string {
  if (!setCookieHeader) return "";
  const cookies = Array.isArray(setCookieHeader) ? setCookieHeader : [setCookieHeader];
  return cookies.map((c) => c.split(";")[0]).join("; ");
}

describe("Projects API", () => {
  const owner = {
    name: "Project Owner",
    email: `project-owner-${Date.now()}@example.com`,
    password: "Password1",
  };

  const member = {
    name: "Project Member",
    email: `project-member-${Date.now()}@example.com`,
    password: "Password1",
  };

  let ownerCookies = "";
  let memberCookies = "";
  let workspaceId = "";
  let projectId = "";

  beforeAll(async () => {
    const ownerRes = await request(app).post(`${AUTH}/register`).send(owner);
    ownerCookies = extractCookies(ownerRes.headers["set-cookie"]);

    const memberRes = await request(app).post(`${AUTH}/register`).send(member);
    memberCookies = extractCookies(memberRes.headers["set-cookie"]);

    const wsRes = await request(app)
      .post(WORKSPACES)
      .set("Cookie", ownerCookies)
      .send({ name: "Projects Workspace" })
      .expect(201);

    workspaceId = wsRes.body.data.workspace.id;

    await request(app)
      .post(`${WORKSPACES}/${workspaceId}/members`)
      .set("Cookie", ownerCookies)
      .send({ email: member.email, role: Role.MEMBER })
      .expect(201);
  });

  afterAll(async () => {
    if (workspaceId) {
      await prisma.activityLog.deleteMany({ where: { workspaceId } });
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

  it("creates a project as OWNER", async () => {
    const res = await request(app)
      .post(`${WORKSPACES}/${workspaceId}/projects`)
      .set("Cookie", ownerCookies)
      .send({ name: "Mobile App", keyPrefix: "MO", description: "iOS and Android", color: "#6366f1" })
      .expect(201);

    expect(res.body.data.project.name).toBe("Mobile App");
    expect(res.body.data.project.keyPrefix).toBe("MO");
    expect(res.body.data.project.color).toBe("#6366f1");
    projectId = res.body.data.project.id;
  });

  it("lists projects for workspace members", async () => {
    const res = await request(app)
      .get(`${WORKSPACES}/${workspaceId}/projects`)
      .set("Cookie", memberCookies)
      .expect(200);

    expect(res.body.data.items.length).toBe(1);
    expect(res.body.data.items[0].name).toBe("Mobile App");
  });

  it("gets project by id", async () => {
    const res = await request(app)
      .get(`${WORKSPACES}/${workspaceId}/projects/${projectId}`)
      .set("Cookie", ownerCookies)
      .expect(200);

    expect(res.body.data.project.id).toBe(projectId);
  });

  it("updates project as OWNER", async () => {
    const res = await request(app)
      .patch(`${WORKSPACES}/${workspaceId}/projects/${projectId}`)
      .set("Cookie", ownerCookies)
      .send({ name: "Mobile Platform" })
      .expect(200);

    expect(res.body.data.project.name).toBe("Mobile Platform");
  });

  it("updates project key prefix", async () => {
    const res = await request(app)
      .patch(`${WORKSPACES}/${workspaceId}/projects/${projectId}`)
      .set("Cookie", ownerCookies)
      .send({ keyPrefix: "MP" })
      .expect(200);

    expect(res.body.data.project.keyPrefix).toBe("MP");
  });

  it("rejects duplicate key prefix in workspace", async () => {
    await request(app)
      .post(`${WORKSPACES}/${workspaceId}/projects`)
      .set("Cookie", ownerCookies)
      .send({ name: "Another App", keyPrefix: "MO" })
      .expect(400);
  });

  it("rejects project creation from MEMBER", async () => {
    await request(app)
      .post(`${WORKSPACES}/${workspaceId}/projects`)
      .set("Cookie", memberCookies)
      .send({ name: "Blocked Project", keyPrefix: "BP" })
      .expect(403);
  });

  it("archives a project", async () => {
    const res = await request(app)
      .post(`${WORKSPACES}/${workspaceId}/projects/${projectId}/archive`)
      .set("Cookie", ownerCookies)
      .expect(200);

    expect(res.body.data.project.isArchived).toBe(true);
  });

  it("excludes archived projects by default", async () => {
    const res = await request(app)
      .get(`${WORKSPACES}/${workspaceId}/projects`)
      .set("Cookie", ownerCookies)
      .expect(200);

    expect(res.body.data.items.length).toBe(0);
  });

  it("includes archived projects when requested", async () => {
    const res = await request(app)
      .get(`${WORKSPACES}/${workspaceId}/projects`)
      .query({ includeArchived: "true" })
      .set("Cookie", ownerCookies)
      .expect(200);

    expect(res.body.data.items.length).toBe(1);
  });

  it("soft deletes a project", async () => {
    await request(app)
      .delete(`${WORKSPACES}/${workspaceId}/projects/${projectId}`)
      .set("Cookie", ownerCookies)
      .expect(204);
  });
});
