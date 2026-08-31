import type { ConnectionOptions as BullMQConnectionOptions } from "bullmq";
import type { RedisOptions } from "ioredis";
import { env } from "@config/env";

const REDIS_URL = process.env["REDIS_URL"];

function baseRedisOptions(): RedisOptions {
  return {
    maxRetriesPerRequest: null,
    enableReadyCheck: false,
    lazyConnect: true,
    connectTimeout: 10_000,
    ...(REDIS_URL?.startsWith("rediss://") ? { tls: {} } : {}),
  };
}

export function getRedisClientOptions(): RedisOptions | string {
  if (REDIS_URL) {
    return REDIS_URL;
  }

  return {
    ...baseRedisOptions(),
    host: env.REDIS_HOST,
    port: env.REDIS_PORT,
    db: env.REDIS_DB,
    ...(env.REDIS_PASSWORD ? { password: env.REDIS_PASSWORD } : {}),
  };
}

export function getRedisConstructorOptions(): RedisOptions {
  return baseRedisOptions();
}

export function getBullMQConnection(): BullMQConnectionOptions {
  if (REDIS_URL) {
    return {
      url: REDIS_URL,
      ...(REDIS_URL.startsWith("rediss://") ? { tls: {} } : {}),
      maxRetriesPerRequest: null,
    };
  }

  return {
    host: env.REDIS_HOST,
    port: env.REDIS_PORT,
    db: env.REDIS_DB,
    ...(env.REDIS_PASSWORD ? { password: env.REDIS_PASSWORD } : {}),
    maxRetriesPerRequest: null,
  };
}
