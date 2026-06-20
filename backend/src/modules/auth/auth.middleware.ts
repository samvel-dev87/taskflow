import type { Request, Response, NextFunction } from "express";
import passport from "passport";
import type { JwtPayload } from "@common/types";
import { UnauthorizedError } from "@common/errors";

export const authenticate = (req: Request, res: Response, next: NextFunction): void => {
  passport.authenticate(
    "jwt",
    { session: false },
    (err: Error | null, payload: JwtPayload | false) => {
      if (err) return next(err);
      if (!payload) return next(new UnauthorizedError("Authentication required"));
      req.user = payload;
      next();
    },
  )(req, res, next);
};

export const optionalAuthenticate = (req: Request, res: Response, next: NextFunction): void => {
  passport.authenticate(
    "jwt",
    { session: false },
    (_err: Error | null, payload: JwtPayload | false) => {
      if (payload) req.user = payload;
      next();
    },
  )(req, res, next);
};
