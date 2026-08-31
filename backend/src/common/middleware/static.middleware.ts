import fs from "node:fs";
import path from "node:path";
import type { Express, Request, Response, NextFunction } from "express";
import express from "express";
import { env } from "@config/env";

const CLIENT_DIST_DIR = path.join(__dirname, "..", "..", "..", "public");

export function registerStaticFrontend(app: Express): void {
  if (!env.SERVE_FRONTEND) return;

  const indexHtml = path.join(CLIENT_DIST_DIR, "index.html");
  if (!fs.existsSync(indexHtml)) {
    return;
  }

  app.use(
    express.static(CLIENT_DIST_DIR, {
      index: false,
      maxAge: env.NODE_ENV === "production" ? "1d" : 0,
    }),
  );

  app.get("*", (req: Request, res: Response, next: NextFunction) => {
    if (
      req.path.startsWith(env.API_PREFIX) ||
      req.path.startsWith("/socket.io")
    ) {
      next();
      return;
    }

    res.sendFile(indexHtml);
  });
}
