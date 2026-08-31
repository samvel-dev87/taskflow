import "express-async-errors";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import compression from "compression";
import cookieParser from "cookie-parser";
import hpp from "hpp";
import rateLimit from "express-rate-limit";
import passport from "passport";
import { env } from "@config/env";
import { configurePassport } from "@config/passport";
import { requestLogger } from "@common/middleware/request-logger.middleware";
import { errorMiddleware } from "@common/middleware/error.middleware";
import { notFoundMiddleware } from "@common/middleware/not-found.middleware";
import { registerRoutes } from "@routes/index";
import { registerStaticFrontend } from "@common/middleware/static.middleware";

export function createApp(): express.Application {
  const app = express();

  // ─── Trust proxy (needed for rate limiting behind load balancers) ────────────
  app.set("trust proxy", 1);

  // ─── Security headers ────────────────────────────────────────────────────────
  app.use(
    helmet({
      crossOriginEmbedderPolicy: false,
      contentSecurityPolicy: env.NODE_ENV === "production",
    }),
  );

  // ─── CORS ────────────────────────────────────────────────────────────────────
  app.use(
    cors({
      origin: env.CLIENT_URL,
      credentials: true,
      methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
      allowedHeaders: ["Content-Type", "Authorization", "X-Requested-With"],
    }),
  );

  // ─── Rate limiting (production only) ─────────────────────────────────────────
  if (env.NODE_ENV === "production") {
    const skipHealthChecks = (req: express.Request): boolean =>
      req.path.startsWith(`${env.API_PREFIX}/health`);

    const authLimiter = rateLimit({
      windowMs: 15 * 60 * 1000,
      max: 20,
      standardHeaders: true,
      legacyHeaders: false,
      message: {
        success: false,
        message: "Too many auth attempts, please try again later",
      },
    });
    app.use(`${env.API_PREFIX}/auth`, authLimiter);

    const limiter = rateLimit({
      windowMs: env.RATE_LIMIT_WINDOW_MS,
      max: env.RATE_LIMIT_MAX_REQUESTS,
      standardHeaders: true,
      legacyHeaders: false,
      skip: skipHealthChecks,
      message: {
        success: false,
        message: "Too many requests, please try again later",
      },
    });
    app.use(limiter);
  }

  // ─── Body parsing ────────────────────────────────────────────────────────────
  app.use(express.json({ limit: "10mb" }));
  app.use(express.urlencoded({ extended: true, limit: "10mb" }));

  // ─── Cookie parsing ──────────────────────────────────────────────────────────
  app.use(cookieParser(env.COOKIE_SECRET));

  // ─── HTTP parameter pollution prevention ─────────────────────────────────────
  app.use(hpp());

  // ─── Compression ─────────────────────────────────────────────────────────────
  app.use(compression());

  // ─── Passport ────────────────────────────────────────────────────────────────
  configurePassport();
  app.use(passport.initialize());

  // ─── Request logging ─────────────────────────────────────────────────────────
  app.use(requestLogger);

  // ─── Routes ──────────────────────────────────────────────────────────────────
  registerRoutes(app);

  // ─── SPA static files (production monolith deploy) ───────────────────────────
  registerStaticFrontend(app);

  // ─── 404 handler ─────────────────────────────────────────────────────────────
  app.use(notFoundMiddleware);

  // ─── Global error handler (must be last) ─────────────────────────────────────
  app.use(errorMiddleware);

  return app;
}
