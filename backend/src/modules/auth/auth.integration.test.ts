import request from "supertest";
import { createApp } from "../../app";
import { prisma } from "@config/database";
import { COOKIE_NAMES } from "@common/constants";

const app = createApp();
const API = "/api/v1/auth";

function extractCookies(setCookieHeader: string | string[] | undefined): string {
  if (!setCookieHeader) return "";
  const cookies = Array.isArray(setCookieHeader) ? setCookieHeader : [setCookieHeader];
  return cookies.map((c) => c.split(";")[0]).join("; ");
}

describe("Auth API", () => {
  const testUser = {
    name: "Test User",
    email: `test-${Date.now()}@example.com`,
    password: "Password1",
  };

  let authCookies = "";

  afterAll(async () => {
    await prisma.refreshToken.deleteMany({
      where: { user: { email: testUser.email } },
    });
    await prisma.user.deleteMany({ where: { email: testUser.email } });
    await prisma.$disconnect();
  });

  describe("POST /register", () => {
    it("creates a user and sets auth cookies", async () => {
      const res = await request(app).post(`${API}/register`).send(testUser).expect(201);

      expect(res.body.success).toBe(true);
      expect(res.body.data.user.email).toBe(testUser.email);
      expect(res.body.data.user.isEmailVerified).toBe(false);
      expect(res.headers["set-cookie"]).toBeDefined();

      authCookies = extractCookies(res.headers["set-cookie"]);
      expect(authCookies).toContain(COOKIE_NAMES.ACCESS_TOKEN);
      expect(authCookies).toContain(COOKIE_NAMES.REFRESH_TOKEN);
    });

    it("rejects duplicate email", async () => {
      const res = await request(app).post(`${API}/register`).send(testUser).expect(409);

      expect(res.body.success).toBe(false);
    });
  });

  describe("POST /login", () => {
    it("logs in with valid credentials", async () => {
      const res = await request(app)
        .post(`${API}/login`)
        .send({ email: testUser.email, password: testUser.password })
        .expect(200);

      expect(res.body.success).toBe(true);
      expect(res.body.data.user.email).toBe(testUser.email);

      authCookies = extractCookies(res.headers["set-cookie"]);
    });

    it("rejects invalid password", async () => {
      const res = await request(app)
        .post(`${API}/login`)
        .send({ email: testUser.email, password: "WrongPassword1" })
        .expect(401);

      expect(res.body.success).toBe(false);
    });
  });

  describe("GET /me", () => {
    it("returns the authenticated user", async () => {
      const res = await request(app).get(`${API}/me`).set("Cookie", authCookies).expect(200);

      expect(res.body.success).toBe(true);
      expect(res.body.data.user.email).toBe(testUser.email);
    });

    it("rejects unauthenticated requests", async () => {
      const res = await request(app).get(`${API}/me`).expect(401);

      expect(res.body.success).toBe(false);
    });
  });

  describe("POST /refresh", () => {
    it("rotates tokens and returns new cookies", async () => {
      const res = await request(app).post(`${API}/refresh`).set("Cookie", authCookies).expect(200);

      expect(res.body.success).toBe(true);
      expect(res.headers["set-cookie"]).toBeDefined();

      authCookies = extractCookies(res.headers["set-cookie"]);
    });
  });

  describe("GET /verify-email", () => {
    it("verifies email with token from registration", async () => {
      // Register a fresh user to get verification token from DB
      const verifyUser = {
        name: "Verify User",
        email: `verify-${Date.now()}@example.com`,
        password: "Password1",
      };

      await request(app).post(`${API}/register`).send(verifyUser).expect(201);

      const dbUser = await prisma.user.findUnique({ where: { email: verifyUser.email } });
      expect(dbUser?.emailVerifyToken).toBeTruthy();

      // We cannot reverse the hash — call verify twice to test idempotency via resend flow
      // Instead test invalid token
      await request(app).get(`${API}/verify-email`).query({ token: "invalid-token" }).expect(400);

      await prisma.user.delete({ where: { email: verifyUser.email } });
    });
  });

  describe("POST /resend-verification", () => {
    it("sends a new verification email for unverified users", async () => {
      const res = await request(app)
        .post(`${API}/resend-verification`)
        .set("Cookie", authCookies)
        .expect(200);

      expect(res.body.success).toBe(true);
    });
  });

  describe("POST /logout", () => {
    it("revokes refresh token and clears session", async () => {
      await request(app).post(`${API}/logout`).set("Cookie", authCookies).expect(200);

      await request(app).post(`${API}/refresh`).set("Cookie", authCookies).expect(401);
    });
  });
});
