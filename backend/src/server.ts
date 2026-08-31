import "dotenv/config";
import { createServer } from "node:http";
import { createApp } from "./app";
import { env } from "@config/env";
import { connectDatabase, disconnectDatabase } from "@config/database";
import { connectRedis, disconnectRedis } from "@config/redis";
import { logger } from "@common/logger";
import { initSocketServer } from "@sockets/socket.server";
import { startWorkers, stopWorkers } from "@jobs/workers";

async function bootstrap(): Promise<void> {
  // ─── Establish infrastructure connections before binding port ─────────────
  logger.info("Connecting to PostgreSQL...");
  await connectDatabase();
  logger.info("PostgreSQL connected");

  logger.info("Connecting to Redis...");
  await connectRedis();
  logger.info("Redis connected");

  // ─── Create HTTP server ───────────────────────────────────────────────────
  const app = createApp();
  const httpServer = createServer(app);
  initSocketServer(httpServer);

  await startWorkers();

  const host = "0.0.0.0";
  httpServer.listen(env.PORT, host, () => {
    logger.info(
      `🚀  TaskFlow API running on http://${host}:${env.PORT} [${env.NODE_ENV}]`,
    );
    logger.info(`📋  Health check → ${env.API_PREFIX}/health`);
  });

  // ─── Graceful shutdown ────────────────────────────────────────────────────
  const shutdown = async (signal: string): Promise<void> => {
    logger.info(`${signal} received – shutting down gracefully`);

    httpServer.close(async () => {
      logger.info("HTTP server closed");

      await disconnectDatabase();
      logger.info("PostgreSQL disconnected");

      await stopWorkers();

      await disconnectRedis();
      logger.info("Redis disconnected");

      logger.info("Shutdown complete");
      process.exit(0);
    });

    // Force shutdown if graceful close exceeds 10 s
    setTimeout(() => {
      logger.error("Forced shutdown after timeout");
      process.exit(1);
    }, 10_000);
  };

  process.on("SIGTERM", () => void shutdown("SIGTERM"));
  process.on("SIGINT", () => void shutdown("SIGINT"));

  process.on("unhandledRejection", (reason) => {
    logger.error({ reason }, "Unhandled promise rejection");
    process.exit(1);
  });

  process.on("uncaughtException", (err) => {
    logger.error({ err }, "Uncaught exception");
    process.exit(1);
  });
}

void bootstrap().catch((err: unknown) => {
  logger.error({ err }, "Failed to start TaskFlow API");
  process.exit(1);
});
