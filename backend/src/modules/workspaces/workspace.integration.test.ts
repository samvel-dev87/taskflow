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

describe("Workspaces API", () => {
  const owner = {
    name: "Workspace Owner",
    email: `owner-${Date.now()}@example.com`,
    password: "Password1",
  };

  const member = {
    name: "Workspace Member",
    email: `member-${Date.now()}@example.com`,
    password: "Password1",
  };

  let ownerCookies = "";
  let memberCookies = "";
  let workspaceId = "";
  let memberUserId = "";

  beforeAll(async () => {
    const ownerRes = await request(app).post(`${AUTH}/register`).send(owner);
    ownerCookies = extractCookies(ownerRes.headers["set-cookie"]);

    const memberRes = await request(app).post(`${AUTH}/register`).send(member);
    memberCookies = extractCookies(memberRes.headers["set-cookie"]);
    memberUserId = memberRes.body.data.user.id;
  });

  afterAll(async () => {
    if (workspaceId) {
      await prisma.activityLog.deleteMany({ where: { workspaceId } });
      await prisma.workspaceMember.deleteMany({ where: { workspaceId } });
      await prisma.workspace.deleteMany({ where: { id: workspaceId } });
    }
    await prisma.refreshToken.deleteMany({
      where: { user: { email: { in: [owner.email, member.email] } } },
    });
    await prisma.user.deleteMany({ where: { email: { in: [owner.email, member.email] } } });
    await prisma.$disconnect();
  });

  it("creates a workspace and assigns OWNER role", async () => {
    const res = await request(app)
      .post(WORKSPACES)
      .set("Cookie", ownerCookies)
      .send({ name: "Engineering Team", description: "Core product team" })
      .expect(201);

    expect(res.body.success).toBe(true);
    expect(res.body.data.workspace.name).toBe("Engineering Team");
    expect(res.body.data.workspace.slug).toBe("engineering-team");
    expect(res.body.data.workspace.currentUserRole).toBe(Role.OWNER);

    workspaceId = res.body.data.workspace.id;
  });

  it("lists workspaces for the authenticated user", async () => {
    const res = await request(app).get(WORKSPACES).set("Cookie", ownerCookies).expect(200);

    expect(res.body.data.items.length).toBeGreaterThanOrEqual(1);
    expect(res.body.data.items[0].id).toBe(workspaceId);
  });

  it("rejects access for non-members", async () => {
    await request(app)
      .get(`${WORKSPACES}/${workspaceId}`)
      .set("Cookie", memberCookies)
      .expect(403);
  });

  it("adds a member by email", async () => {
    const res = await request(app)
      .post(`${WORKSPACES}/${workspaceId}/members`)
      .set("Cookie", ownerCookies)
      .send({ email: member.email, role: Role.MEMBER })
      .expect(201);

    expect(res.body.data.member.user.email).toBe(member.email);
  });

  it("allows members to view workspace details", async () => {
    const res = await request(app)
      .get(`${WORKSPACES}/${workspaceId}`)
      .set("Cookie", memberCookies)
      .expect(200);

    expect(res.body.data.workspace.id).toBe(workspaceId);
    expect(res.body.data.workspace.currentUserRole).toBe(Role.MEMBER);
  });

  it("updates workspace as OWNER", async () => {
    const res = await request(app)
      .patch(`${WORKSPACES}/${workspaceId}`)
      .set("Cookie", ownerCookies)
      .send({ name: "Engineering", description: "Updated description" })
      .expect(200);

    expect(res.body.data.workspace.name).toBe("Engineering");
  });

  it("rejects workspace update from MEMBER", async () => {
    await request(app)
      .patch(`${WORKSPACES}/${workspaceId}`)
      .set("Cookie", memberCookies)
      .send({ name: "Hacked Name" })
      .expect(403);
  });

  it("lists workspace members", async () => {
    const res = await request(app)
      .get(`${WORKSPACES}/${workspaceId}/members`)
      .set("Cookie", ownerCookies)
      .expect(200);

    expect(res.body.data.members.length).toBe(2);
  });

  it("updates member role as OWNER", async () => {
    const res = await request(app)
      .patch(`${WORKSPACES}/${workspaceId}/members/${memberUserId}`)
      .set("Cookie", ownerCookies)
      .send({ role: Role.ADMIN })
      .expect(200);

    expect(res.body.data.member.role).toBe(Role.ADMIN);
  });

  it("removes a member as OWNER", async () => {
    await request(app)
      .delete(`${WORKSPACES}/${workspaceId}/members/${memberUserId}`)
      .set("Cookie", ownerCookies)
      .expect(204);
  });
});
