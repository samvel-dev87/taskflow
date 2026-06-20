import request from "supertest";
import { Role } from "@prisma/client";
import { createApp } from "../../app";
import { prisma } from "@config/database";
import { hashToken } from "@common/utils/hash.util";

const app = createApp();
const AUTH = "/api/v1/auth";
const WORKSPACES = "/api/v1/workspaces";
const INVITATIONS = "/api/v1/invitations";

function extractCookies(setCookieHeader: string | string[] | undefined): string {
  if (!setCookieHeader) return "";
  const cookies = Array.isArray(setCookieHeader) ? setCookieHeader : [setCookieHeader];
  return cookies.map((c) => c.split(";")[0]).join("; ");
}

describe("Workspace Invitations API", () => {
  const owner = {
    name: "Invite Owner",
    email: `invite-owner-${Date.now()}@example.com`,
    password: "Password1",
  };

  const invitee = {
    name: "Invitee User",
    email: `invitee-${Date.now()}@example.com`,
    password: "Password1",
  };

  let ownerCookies = "";
  let inviteeCookies = "";
  let workspaceId = "";
  let invitationId = "";
  let rawToken = "";

  beforeAll(async () => {
    const ownerRes = await request(app).post(`${AUTH}/register`).send(owner);
    ownerCookies = extractCookies(ownerRes.headers["set-cookie"]);

    const inviteeRes = await request(app).post(`${AUTH}/register`).send(invitee);
    inviteeCookies = extractCookies(inviteeRes.headers["set-cookie"]);

    const wsRes = await request(app)
      .post(WORKSPACES)
      .set("Cookie", ownerCookies)
      .send({ name: "Invite Test Workspace" })
      .expect(201);

    workspaceId = wsRes.body.data.workspace.id;
  });

  afterAll(async () => {
    if (workspaceId) {
      await prisma.notification.deleteMany({
        where: { user: { email: { in: [owner.email, invitee.email] } } },
      });
      await prisma.activityLog.deleteMany({ where: { workspaceId } });
      await prisma.workspaceInvitation.deleteMany({ where: { workspaceId } });
      await prisma.workspaceMember.deleteMany({ where: { workspaceId } });
      await prisma.workspace.deleteMany({ where: { id: workspaceId } });
    }
    await prisma.refreshToken.deleteMany({
      where: { user: { email: { in: [owner.email, invitee.email] } } },
    });
    await prisma.user.deleteMany({ where: { email: { in: [owner.email, invitee.email] } } });
    await prisma.$disconnect();
  });

  it("sends a workspace invitation", async () => {
    const res = await request(app)
      .post(`${WORKSPACES}/${workspaceId}/invitations`)
      .set("Cookie", ownerCookies)
      .send({ email: invitee.email, role: Role.MEMBER })
      .expect(201);

    expect(res.body.success).toBe(true);
    expect(res.body.data.invitation.email).toBe(invitee.email);
    expect(res.body.data.invitation.role).toBe(Role.MEMBER);

    invitationId = res.body.data.invitation.id;

    rawToken = `test-invite-token-${Date.now()}`;
    await prisma.workspaceInvitation.update({
      where: { id: invitationId },
      data: { token: hashToken(rawToken) },
    });
  });

  it("lists pending invitations", async () => {
    const res = await request(app)
      .get(`${WORKSPACES}/${workspaceId}/invitations`)
      .set("Cookie", ownerCookies)
      .expect(200);

    expect(res.body.data.invitations.length).toBe(1);
    expect(res.body.data.invitations[0].email).toBe(invitee.email);
  });

  it("returns invitation preview by token", async () => {
    const res = await request(app)
      .get(`${INVITATIONS}/preview`)
      .query({ token: rawToken })
      .expect(200);

    expect(res.body.data.invitation.workspace.name).toBe("Invite Test Workspace");
    expect(res.body.data.invitation.email).toBe(invitee.email);
    expect(res.body.data.invitation.isAccepted).toBe(false);
  });

  it("accepts invitation as invitee", async () => {
    const res = await request(app)
      .post(`${INVITATIONS}/accept`)
      .set("Cookie", inviteeCookies)
      .send({ token: rawToken })
      .expect(200);

    expect(res.body.data.workspace.id).toBe(workspaceId);
    expect(res.body.data.role).toBe(Role.MEMBER);

    const membership = await prisma.workspaceMember.findUnique({
      where: { workspaceId_userId: { workspaceId, userId: (await prisma.user.findUnique({ where: { email: invitee.email } }))!.id } },
    });
    expect(membership).not.toBeNull();
  });

  it("rejects duplicate invitation for existing member", async () => {
    await request(app)
      .post(`${WORKSPACES}/${workspaceId}/invitations`)
      .set("Cookie", ownerCookies)
      .send({ email: invitee.email, role: Role.MEMBER })
      .expect(409);
  });

  it("rejects invitation from non-admin member", async () => {
    await request(app)
      .post(`${WORKSPACES}/${workspaceId}/invitations`)
      .set("Cookie", inviteeCookies)
      .send({ email: "someone@example.com", role: Role.MEMBER })
      .expect(403);
  });
});

describe("My invitations API", () => {
  const owner = {
    name: "My Invite Owner",
    email: `my-invite-owner-${Date.now()}@example.com`,
    password: "Password1",
  };

  const invitee = {
    name: "My Invitee",
    email: `my-invitee-${Date.now()}@example.com`,
    password: "Password1",
  };

  let ownerCookies = "";
  let inviteeCookies = "";
  let workspaceId = "";
  let invitationId = "";

  beforeAll(async () => {
    const ownerRes = await request(app).post(`${AUTH}/register`).send(owner);
    ownerCookies = extractCookies(ownerRes.headers["set-cookie"]);

    const inviteeRes = await request(app).post(`${AUTH}/register`).send(invitee);
    inviteeCookies = extractCookies(inviteeRes.headers["set-cookie"]);

    const wsRes = await request(app)
      .post(WORKSPACES)
      .set("Cookie", ownerCookies)
      .send({ name: "My Invites Workspace" })
      .expect(201);

    workspaceId = wsRes.body.data.workspace.id;

    const invRes = await request(app)
      .post(`${WORKSPACES}/${workspaceId}/invitations`)
      .set("Cookie", ownerCookies)
      .send({ email: invitee.email, role: Role.MEMBER })
      .expect(201);

    invitationId = invRes.body.data.invitation.id;
  });

  afterAll(async () => {
    if (workspaceId) {
      await prisma.notification.deleteMany({
        where: { user: { email: { in: [owner.email, invitee.email] } } },
      });
      await prisma.activityLog.deleteMany({ where: { workspaceId } });
      await prisma.workspaceInvitation.deleteMany({ where: { workspaceId } });
      await prisma.workspaceMember.deleteMany({ where: { workspaceId } });
      await prisma.workspace.deleteMany({ where: { id: workspaceId } });
    }
    await prisma.refreshToken.deleteMany({
      where: { user: { email: { in: [owner.email, invitee.email] } } },
    });
    await prisma.user.deleteMany({ where: { email: { in: [owner.email, invitee.email] } } });
  });

  it("returns pending invitations for invitee email before signup accept", async () => {
    const res = await request(app)
      .get(`${INVITATIONS}/pending-by-email`)
      .query({ email: invitee.email })
      .expect(200);

    expect(res.body.data.invitations.length).toBe(1);
    expect(res.body.data.invitations[0].workspaceName).toBe("My Invites Workspace");
  });

  it("lists my pending invitations when authenticated", async () => {
    const res = await request(app)
      .get(`${INVITATIONS}/mine`)
      .set("Cookie", inviteeCookies)
      .expect(200);

    expect(res.body.data.invitations.length).toBe(1);
    expect(res.body.data.invitations[0].id).toBe(invitationId);
  });

  it("accepts invitation by id from the platform", async () => {
    const res = await request(app)
      .post(`${INVITATIONS}/${invitationId}/accept`)
      .set("Cookie", inviteeCookies)
      .expect(200);

    expect(res.body.data.workspace.name).toBe("My Invites Workspace");
    expect(res.body.data.role).toBe(Role.MEMBER);
  });

  it("notifies inviter when invitation is accepted", async () => {
    const res = await request(app)
      .get("/api/v1/notifications")
      .set("Cookie", ownerCookies)
      .expect(200);

    const accepted = res.body.data.items.find(
      (n: { metadata?: { action?: string } }) => n.metadata?.action === "accepted",
    );
    expect(accepted).toBeDefined();
    expect(accepted.message).toContain("My Invitee");
  });

  it("returns empty list after accepting", async () => {
    const res = await request(app)
      .get(`${INVITATIONS}/mine`)
      .set("Cookie", inviteeCookies)
      .expect(200);

    expect(res.body.data.invitations.length).toBe(0);
  });
});
