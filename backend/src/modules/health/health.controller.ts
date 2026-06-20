import type { Request, Response } from "express";
import { prisma } from "@config/database";
import { redis } from "@config/redis";
import { sendSuccess } from "@common/utils/api-response.util";
import { asyncHandler } from "@common/utils/async-handler.util";

export const healthCheck = asyncHandler(async (_req: Request, res: Response): Promise<void> => {
  const checks = await Promise.allSettled([
    prisma.$queryRaw`SELECT 1`,
    redis.ping(),
  ]);

  const db = checks[0].status === "fulfilled" ? "healthy" : "unhealthy";
  const cache = checks[1].status === "fulfilled" ? "healthy" : "unhealthy";

  const isHealthy = db === "healthy" && cache === "healthy";

  const data = {
    status: isHealthy ? "ok" : "degraded",
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    services: {
      database: db,
      redis: cache,
    },
    version: process.env["npm_package_version"] ?? "1.0.0",
  };

  res.status(isHealthy ? 200 : 503).json({
    success: isHealthy,
    message: isHealthy ? "Service is healthy" : "Service is degraded",
    data,
  });
});

export const ping = (_req: Request, res: Response): void => {
  sendSuccess(res, { pong: true }, "pong");
};
