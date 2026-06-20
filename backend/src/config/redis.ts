import Redis from "ioredis";
import { env } from "@config/env";
import { logger } from "@common/logger";

const redisOptions = {
  host: env.REDIS_HOST,
  port: env.REDIS_PORT,
  db: env.REDIS_DB,
  ...(env.REDIS_PASSWORD ? { password: env.REDIS_PASSWORD } : {}),
  maxRetriesPerRequest: null,
  enableReadyCheck: false,
  lazyConnect: true,
};

export const redis = new Redis(redisOptions);
export const redisSubscriber = new Redis(redisOptions);

redis.on("connect", () => logger.info("Redis client connected"));
redis.on("ready", () => logger.info("Redis client ready"));
redis.on("error", (err) => logger.error({ err }, "Redis client error"));
redis.on("close", () => logger.warn("Redis connection closed"));
redis.on("reconnecting", () => logger.info("Redis reconnecting"));

export async function connectRedis(): Promise<void> {
  await redis.connect();
}

export async function disconnectRedis(): Promise<void> {
  await redis.quit();
  await redisSubscriber.quit();
}
