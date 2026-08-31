import { z } from "zod";

function applyRedisUrl(env: NodeJS.ProcessEnv): NodeJS.ProcessEnv {
  const redisUrl = env["REDIS_URL"];
  if (!redisUrl || env["REDIS_HOST"]) {
    return env;
  }

  try {
    const parsed = new URL(redisUrl);
    const nextEnv = { ...env };
    nextEnv["REDIS_HOST"] = parsed.hostname;
    nextEnv["REDIS_PORT"] = parsed.port || "6379";
    if (parsed.password) {
      nextEnv["REDIS_PASSWORD"] = decodeURIComponent(parsed.password);
    }
    const db = parsed.pathname.replace(/^\//, "");
    if (db) {
      nextEnv["REDIS_DB"] = db;
    }
    return nextEnv;
  } catch {
    return env;
  }
}

const envSchema = z.object({
  // Application
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().positive().default(5000),
  CLIENT_URL: z.string().url(),
  API_PREFIX: z.string().default("/api/v1"),
  SERVE_FRONTEND: z
    .enum(["true", "false"])
    .default("false")
    .transform((v) => v === "true"),

  // Database
  DATABASE_URL: z.string().min(1, "DATABASE_URL is required"),

  // Redis
  REDIS_HOST: z.string().default("127.0.0.1"),
  REDIS_PORT: z.coerce.number().int().positive().default(6379),
  REDIS_PASSWORD: z.string().optional(),
  REDIS_DB: z.coerce.number().int().min(0).default(0),

  // JWT
  JWT_ACCESS_SECRET: z.string().min(32, "JWT_ACCESS_SECRET must be at least 32 characters"),
  JWT_REFRESH_SECRET: z.string().min(32, "JWT_REFRESH_SECRET must be at least 32 characters"),
  JWT_ACCESS_EXPIRES_IN: z.string().default("15m"),
  JWT_REFRESH_EXPIRES_IN: z.string().default("7d"),

  // Cookies
  COOKIE_SECRET: z.string().min(32, "COOKIE_SECRET must be at least 32 characters"),

  // Google OAuth
  GOOGLE_CLIENT_ID: z.string().optional(),
  GOOGLE_CLIENT_SECRET: z.string().optional(),
  GOOGLE_CALLBACK_URL: z.string().url().optional(),

  // Email
  SMTP_HOST: z.string().default("sandbox.smtp.mailtrap.io"),
  SMTP_PORT: z.coerce.number().int().positive().default(2525),
  SMTP_USER: z.string().optional(),
  SMTP_PASS: z.string().optional(),
  EMAIL_FROM: z.string().default("TaskFlow <noreply@taskflow.app>"),

  // Cloudinary
  CLOUDINARY_CLOUD_NAME: z.string().optional(),
  CLOUDINARY_API_KEY: z.string().optional(),
  CLOUDINARY_API_SECRET: z.string().optional(),

  // Rate Limiting
  RATE_LIMIT_WINDOW_MS: z.coerce.number().int().positive().default(900_000),
  RATE_LIMIT_MAX_REQUESTS: z.coerce.number().int().positive().default(100),

  // Background jobs (BullMQ)
  JOBS_ENABLED: z
    .enum(["true", "false"])
    .default("true")
    .transform((v) => v === "true"),
  DUE_REMINDER_CRON: z.string().default("0 9 * * *"),
  // WebRTC TURN (optional — required for production calls behind NAT)
  TURN_URL: z.string().optional(),
  TURN_USERNAME: z.string().optional(),
  TURN_CREDENTIAL: z.string().optional(),
});

const parsed = envSchema.safeParse(applyRedisUrl(process.env));

if (!parsed.success) {
  const formatted = parsed.error.format();
  console.error("❌  Invalid environment variables:\n", JSON.stringify(formatted, null, 2));
  process.exit(1);
}

export const env = parsed.data;
export type Env = typeof env;
