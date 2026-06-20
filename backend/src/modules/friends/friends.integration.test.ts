import request from "supertest";
import { createApp } from "../../app";
import { prisma } from "@config/database";

const app = createApp();
const AUTH = "/api/v1/auth";
const FRIENDS = "/api/v1/friends";
const WORKSPACES = "/api/v1/workspaces";

function extractCookies(setCookieHeader: string | string[] | undefined): string {
  if (!setCookieHeader) return "";
  const cookies = Array.isArray(setCookieHeader) ? setCookieHeader : [setCookieHeader];
  return cookies.map((c) => c.split(";")[0]).join("; ");
}

describe("Friends API", () => {
  const userA = {
    name: "Friend User A",
    email: `friend-a-${Date.now()}@example.com`,
    password: "Password1",
  };
  const userB = {
    name: "Friend User B",
    email: `friend-b-${Date.now()}@example.com`,
    password: "Password1",
  };
  const userC = {
    name: "Friend User C",
    email: `friend-c-${Date.now()}@example.com`,
    password: "Password1",
  };

  let cookiesA = "";
  let cookiesB = "";
  let userBId = "";
  let userCId = "";
  let workspaceId = "";
  let requestId = "";

  beforeAll(async () => {
    const resA = await request(app).post(`${AUTH}/register`).send(userA);
    cookiesA = extractCookies(resA.headers["set-cookie"]);

    const resB = await request(app).post(`${AUTH}/register`).send(userB);
    cookiesB = extractCookies(resB.headers["set-cookie"]);
    userBId = resB.body.data.user.id;

    const resC = await request(app).post(`${AUTH}/register`).send(userC);
    userCId = resC.body.data.user.id;

    const wsRes = await request(app)
      .post(WORKSPACES)
      .set("Cookie", cookiesA)
      .send({ name: "Friends Test Workspace" })
      .expect(201);
    workspaceId = wsRes.body.data.workspace.id;

    await request(app)
      .post(`${WORKSPACES}/${workspaceId}/members`)
      .set("Cookie", cookiesA)
      .send({ email: userC.email })
      .expect(201);
  });

  afterAll(async () => {
    await prisma.chatMessage.deleteMany({
      where: { sender: { email: { in: [userA.email, userB.email, userC.email] } } },
    });
    await prisma.chatParticipant.deleteMany({
      where: { user: { email: { in: [userA.email, userB.email, userC.email] } } },
    });
    await prisma.chatConversation.deleteMany({
      where: { createdBy: { email: { in: [userA.email, userB.email, userC.email] } } },
    });
    await prisma.friendRequest.deleteMany({
      where: {
        OR: [
          { sender: { email: { in: [userA.email, userB.email, userC.email] } } },
          { receiver: { email: { in: [userA.email, userB.email, userC.email] } } },
        ],
      },
    });
    await prisma.friendship.deleteMany({
      where: {
        OR: [
          { userA: { email: { in: [userA.email, userB.email, userC.email] } } },
          { userB: { email: { in: [userA.email, userB.email, userC.email] } } },
        ],
      },
    });
    if (workspaceId) {
      await prisma.workspaceMember.deleteMany({ where: { workspaceId } });
      await prisma.workspace.deleteMany({ where: { id: workspaceId } });
    }
    await prisma.refreshToken.deleteMany({
      where: { user: { email: { in: [userA.email, userB.email, userC.email] } } },
    });
    await prisma.user.deleteMany({
      where: { email: { in: [userA.email, userB.email, userC.email] } },
    });
    await prisma.$disconnect();
  });

  it("sends a friend request by userId", async () => {
    const res = await request(app)
      .post(`${FRIENDS}/requests`)
      .set("Cookie", cookiesA)
      .send({ userId: userBId })
      .expect(201);

    expect(res.body.data.request.receiverId).toBe(userBId);
    requestId = res.body.data.request.id;
  });

  it("blocks duplicate friend requests", async () => {
    await request(app)
      .post(`${FRIENDS}/requests`)
      .set("Cookie", cookiesA)
      .send({ userId: userBId })
      .expect(409);
  });

  it("lists incoming and outgoing requests", async () => {
    const resA = await request(app).get(`${FRIENDS}/requests`).set("Cookie", cookiesA).expect(200);
    expect(resA.body.data.outgoing.length).toBe(1);

    const resB = await request(app).get(`${FRIENDS}/requests`).set("Cookie", cookiesB).expect(200);
    expect(resB.body.data.incoming.length).toBe(1);
  });

  it("accepts a friend request", async () => {
    const res = await request(app)
      .patch(`${FRIENDS}/requests/${requestId}`)
      .set("Cookie", cookiesB)
      .send({ action: "accept" })
      .expect(200);

    expect(res.body.data.friendship).toBeDefined();
  });

  it("lists accepted friends", async () => {
    const res = await request(app).get(FRIENDS).set("Cookie", cookiesA).expect(200);
    expect(res.body.data.friends.length).toBe(1);
    expect(res.body.data.friends[0].userId).toBe(userBId);
  });

  it("suggests workspace teammates who are not friends", async () => {
    const res = await request(app).get(`${FRIENDS}/suggestions`).set("Cookie", cookiesA).expect(200);
    const ids = res.body.data.suggestions.map((s: { user: { id: string } }) => s.user.id);
    expect(ids).toContain(userCId);
    expect(ids).not.toContain(userBId);
  });

  it("removes a friend", async () => {
    await request(app).delete(`${FRIENDS}/${userBId}`).set("Cookie", cookiesA).expect(200);

    const res = await request(app).get(FRIENDS).set("Cookie", cookiesA).expect(200);
    expect(res.body.data.friends.length).toBe(0);
  });
});
