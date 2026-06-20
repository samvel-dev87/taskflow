export const COOKIE_NAMES = {
  ACCESS_TOKEN: "access_token",
  REFRESH_TOKEN: "refresh_token",
} as const;

export const COOKIE_OPTIONS = {
  httpOnly: true,
  secure: process.env["NODE_ENV"] === "production",
  sameSite: "lax" as const,
  path: "/",
};

export const ACCESS_TOKEN_COOKIE_OPTIONS = {
  ...COOKIE_OPTIONS,
  maxAge: 15 * 60 * 1000, // 15 minutes
};

export const REFRESH_TOKEN_COOKIE_OPTIONS = {
  ...COOKIE_OPTIONS,
  maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
};

export const BCRYPT_SALT_ROUNDS = 12;

export const PAGINATION_DEFAULTS = {
  PAGE: 1,
  LIMIT: 20,
  MAX_LIMIT: 100,
} as const;

export const REDIS_PREFIXES = {
  SESSION: "session:",
  REFRESH_TOKEN: "refresh:",
  EMAIL_VERIFY: "email_verify:",
  PASSWORD_RESET: "pwd_reset:",
  RATE_LIMIT: "rate_limit:",
  SOCKET: "socket:",
} as const;

export const JOB_QUEUES = {
  EMAIL: "email",
  NOTIFICATIONS: "notifications",
  REMINDERS: "reminders",
} as const;

export const EMAIL_VERIFY_EXPIRES_IN_MS = 24 * 60 * 60 * 1000; // 24 hours
export const PASSWORD_RESET_EXPIRES_IN_MS = 60 * 60 * 1000; // 1 hour
export const WORKSPACE_INVITE_EXPIRES_IN_MS = 7 * 24 * 60 * 60 * 1000; // 7 days
