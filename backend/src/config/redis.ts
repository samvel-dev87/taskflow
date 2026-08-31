import Redis from "ioredis";
import { logger } from "@common/logger";
import { getRedisClientOptions, getRedisConstructorOptions } from "@config/redis-options";

const clientOptions = getRedisClientOptions();
const constructorOptions = getRedisConstructorOptions();

export const redis =
  typeof clientOptions === "string"
    ? new Redis(clientOptions, constructorOptions)
    : new Redis(clientOptions);

export const redisSubscriber =
  typeof clientOptions === "string"
    ? new Redis(clientOptions, constructorOptions)
    : new Redis(clientOptions);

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
