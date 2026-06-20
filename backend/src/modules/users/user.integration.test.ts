import request from "supertest";
import { Role } from "@prisma/client";
import { createApp } from "../../app";
import { prisma } from "@config/database";

const app = createApp();
const AUTH = "/api/v1/auth";
const USERS = "/api/v1/users";
const WORKSPACES = "/api/v1/workspaces";

function extractCookies(setCookieHeader: string | string[] | undefined): string {
  if (!setCookieHeader) return "";
  const cookies = Array.isArray(setCookieHeader) ? setCookieHeader : [setCookieHeader];
  return cookies.map((c) => c.split(";")[0]).join("; ");
}

describe("Users API", () => {
  const owner = {
    name: "Profile Owner",
    email: `profile-owner-${Date.now()}@example.com`,
    password: "Password1",
  };

  const member = {
    name: "Profile Member",
    email: `profile-member-${Date.now()}@example.com`,
    password: "Password1",
  };

  let ownerCookies = "";
  let memberCookies = "";
  let ownerId = "";
  let memberId = "";
  let workspaceId = "";

  beforeAll(async () => {
    const ownerRes = await request(app).post(`${AUTH}/register`).send(owner);
    ownerCookies = extractCookies(ownerRes.headers["set-cookie"]);
    ownerId = ownerRes.body.data.user.id;

    const memberRes = await request(app).post(`${AUTH}/register`).send(member);
    memberCookies = extractCookies(memberRes.headers["set-cookie"]);
    memberId = memberRes.body.data.user.id;

    const wsRes = await request(app)
      .post(WORKSPACES)
      .set("Cookie", ownerCookies)
      .send({ name: "Profile Workspace" })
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
      await prisma.workspaceMember.deleteMany({ where: { workspaceId } });
      await prisma.workspace.deleteMany({ where: { id: workspaceId } });
    }
    await prisma.refreshToken.deleteMany({
      where: { user: { email: { in: [owner.email, member.email] } } },
    });
    await prisma.user.deleteMany({ where: { email: { in: [owner.email, member.email] } } });
    await prisma.$disconnect();
  });

  it("GET /users/me returns profile with hasPassword", async () => {
    const res = await request(app).get(`${USERS}/me`).set("Cookie", ownerCookies).expect(200);

    expect(res.body.data.user.name).toBe(owner.name);
    expect(res.body.data.user.email).toBe(owner.email);
    expect(res.body.data.user.hasPassword).toBe(true);
  });

  it("PATCH /users/me updates name", async () => {
    const res = await request(app)
      .patch(`${USERS}/me`)
      .set("Cookie", ownerCookies)
      .send({ name: "Updated Owner Name" })
      .expect(200);

    expect(res.body.data.user.name).toBe("Updated Owner Name");
  });

  it("PATCH /users/me/password changes password", async () => {
    await request(app)
      .patch(`${USERS}/me/password`)
      .set("Cookie", ownerCookies)
      .send({ currentPassword: "Password1", newPassword: "Password2" })
      .expect(200);

    await request(app)
      .post(`${AUTH}/login`)
      .send({ email: owner.email, password: "Password2" })
      .expect(200);

    owner.password = "Password2";
  });

  it("rejects incorrect current password", async () => {
    await request(app)
      .patch(`${USERS}/me/password`)
      .set("Cookie", ownerCookies)
      .send({ currentPassword: "WrongPass1", newPassword: "Password3" })
      .expect(400);
  });

  it("POST /users/me/avatar uploads avatar", async () => {
    const res = await request(app)
      .post(`${USERS}/me/avatar`)
      .set("Cookie", memberCookies)
      .attach("avatar", Buffer.from("fake-image"), {
        filename: "avatar.png",
        contentType: "image/png",
      })
      .expect(200);

    expect(res.body.data.user.avatarUrl).toBeTruthy();
  });

  it("GET /users/:userId returns public profile for shared workspace member", async () => {
    const res = await request(app)
      .get(`${USERS}/${memberId}`)
      .set("Cookie", ownerCookies)
      .expect(200);

    expect(res.body.data.profile.id).toBe(memberId);
    expect(res.body.data.profile.name).toBe(member.name);
    expect(res.body.data.profile.email).toBeUndefined();
  });

  it("GET /users/:userId rejects access without shared workspace", async () => {
    const outsider = {
      name: "Outsider",
      email: `profile-outsider-${Date.now()}@example.com`,
      password: "Password1",
    };

    const outsiderRes = await request(app).post(`${AUTH}/register`).send(outsider);
    const outsiderCookies = extractCookies(outsiderRes.headers["set-cookie"]);

    await request(app).get(`${USERS}/${memberId}`).set("Cookie", outsiderCookies).expect(403);

    await prisma.refreshToken.deleteMany({ where: { user: { email: outsider.email } } });
    await prisma.user.deleteMany({ where: { email: outsider.email } });
  });

  it("GET /users/workspace/:workspaceId lists member profiles", async () => {
    const res = await request(app)
      .get(`${USERS}/workspace/${workspaceId}`)
      .set("Cookie", memberCookies)
      .expect(200);

    expect(res.body.data.profiles.length).toBeGreaterThanOrEqual(2);
    expect(res.body.data.profiles.some((p: { id: string }) => p.id === ownerId)).toBe(true);
    expect(res.body.data.profiles[0].email).toBeDefined();
  });
});
