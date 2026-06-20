import request from "supertest";

describe("Production rate limiting", () => {
  it("returns 429 after exceeding the global limit", async () => {
    await jest.isolateModulesAsync(async () => {
      process.env["NODE_ENV"] = "production";
      process.env["RATE_LIMIT_MAX_REQUESTS"] = "3";
      process.env["RATE_LIMIT_WINDOW_MS"] = "60000";
      process.env["JOBS_ENABLED"] = "false";

      const { createApp } = await import("./app");
      const app = createApp();
      const agent = request(app);

      for (let i = 0; i < 3; i++) {
        await agent.get("/api/v1/health/ping").expect(200);
      }

      const res = await agent.get("/api/v1/health/ping").expect(429);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toMatch(/too many requests/i);
    });
  });

  it("applies a stricter limit on auth routes", async () => {
    await jest.isolateModulesAsync(async () => {
      process.env["NODE_ENV"] = "production";
      process.env["RATE_LIMIT_MAX_REQUESTS"] = "1000";
      process.env["RATE_LIMIT_WINDOW_MS"] = "60000";
      process.env["JOBS_ENABLED"] = "false";

      const { createApp } = await import("./app");
      const app = createApp();
      const agent = request(app);

      for (let i = 0; i < 20; i++) {
        await agent.post("/api/v1/auth/login").send({ email: "a@b.com", password: "wrong" });
      }

      const res = await agent.post("/api/v1/auth/login").send({ email: "a@b.com", password: "wrong" }).expect(429);
      expect(res.body.message).toMatch(/too many auth attempts/i);
    });
  });
});
