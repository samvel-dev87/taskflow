import request from "supertest";
import { createApp } from "../../app";
import { prisma } from "@config/database";

const app = createApp();
const AUTH = "/api/v1/auth";
const FRIENDS = "/api/v1/friends";
const CHAT = "/api/v1/chat";

function extractCookies(setCookieHeader: string | string[] | undefined): string {
  if (!setCookieHeader) return "";
  const cookies = Array.isArray(setCookieHeader) ? setCookieHeader : [setCookieHeader];
  return cookies.map((c) => c.split(";")[0]).join("; ");
}

describe("Chat API", () => {
  const userA = {
    name: "Chat User A",
    email: `chat-a-${Date.now()}@example.com`,
    password: "Password1",
  };
  const userB = {
    name: "Chat User B",
    email: `chat-b-${Date.now()}@example.com`,
    password: "Password1",
  };

  let cookiesA = "";
  let cookiesB = "";
  let userAId = "";
  let userBId = "";
  let directConversationId = "";

  beforeAll(async () => {
    const resA = await request(app).post(`${AUTH}/register`).send(userA);
    cookiesA = extractCookies(resA.headers["set-cookie"]);
    userAId = resA.body.data.user.id;

    const resB = await request(app).post(`${AUTH}/register`).send(userB);
    cookiesB = extractCookies(resB.headers["set-cookie"]);
    userBId = resB.body.data.user.id;

    await request(app)
      .post(`${FRIENDS}/requests`)
      .set("Cookie", cookiesA)
      .send({ userId: userBId });

    const requests = await request(app).get(`${FRIENDS}/requests`).set("Cookie", cookiesB);
    const requestId = requests.body.data.incoming[0].id;

    await request(app)
      .patch(`${FRIENDS}/requests/${requestId}`)
      .set("Cookie", cookiesB)
      .send({ action: "accept" });
  });

  afterAll(async () => {
    await prisma.chatMessage.deleteMany({
      where: { sender: { email: { in: [userA.email, userB.email] } } },
    });
    await prisma.chatParticipant.deleteMany({
      where: { user: { email: { in: [userA.email, userB.email] } } },
    });
    await prisma.chatConversation.deleteMany({
      where: { createdBy: { email: { in: [userA.email, userB.email] } } },
    });
    await prisma.friendRequest.deleteMany({
      where: {
        OR: [
          { sender: { email: { in: [userA.email, userB.email] } } },
          { receiver: { email: { in: [userA.email, userB.email] } } },
        ],
      },
    });
    await prisma.friendship.deleteMany({
      where: {
        OR: [
          { userA: { email: { in: [userA.email, userB.email] } } },
          { userB: { email: { in: [userA.email, userB.email] } } },
        ],
      },
    });
    await prisma.refreshToken.deleteMany({
      where: { user: { email: { in: [userA.email, userB.email] } } },
    });
    await prisma.user.deleteMany({ where: { email: { in: [userA.email, userB.email] } } });
    await prisma.$disconnect();
  });

  it("creates a direct conversation", async () => {
    const res = await request(app)
      .post(`${CHAT}/conversations`)
      .set("Cookie", cookiesA)
      .send({ type: "direct", userId: userBId })
      .expect(201);

    expect(res.body.data.conversation.type).toBe("DIRECT");
    directConversationId = res.body.data.conversation.id;
  });

  it("returns the same direct conversation for the same pair", async () => {
    const res = await request(app)
      .post(`${CHAT}/conversations`)
      .set("Cookie", cookiesB)
      .send({ type: "direct", userId: userAId })
      .expect(201);

    expect(res.body.data.conversation.id).toBe(directConversationId);
  });

  it("sends and lists messages", async () => {
    await request(app)
      .post(`${CHAT}/conversations/${directConversationId}/messages`)
      .set("Cookie", cookiesA)
      .send({ content: "Hello there!" })
      .expect(201);

    const res = await request(app)
      .get(`${CHAT}/conversations/${directConversationId}/messages`)
      .set("Cookie", cookiesB)
      .expect(200);

    expect(res.body.data.items.length).toBe(1);
    expect(res.body.data.items[0].content).toBe("Hello there!");
  });

  it("creates a group conversation", async () => {
    const res = await request(app)
      .post(`${CHAT}/conversations`)
      .set("Cookie", cookiesA)
      .send({ type: "group", name: "Test Group", memberIds: [userBId] })
      .expect(201);

    expect(res.body.data.conversation.type).toBe("GROUP");
  });

  it("marks conversation as read", async () => {
    await request(app)
      .post(`${CHAT}/conversations/${directConversationId}/read`)
      .set("Cookie", cookiesB)
      .send({})
      .expect(200);

    const unread = await request(app)
      .get(`${CHAT}/unread-count`)
      .set("Cookie", cookiesB)
      .expect(200);

    expect(unread.body.data.count).toBe(0);
  });

  it("lists conversations with last message", async () => {
    const res = await request(app).get(`${CHAT}/conversations`).set("Cookie", cookiesA).expect(200);
    expect(res.body.data.conversations.length).toBeGreaterThanOrEqual(2);
  });
});
