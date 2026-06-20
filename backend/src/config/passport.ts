import passport from "passport";
import { Strategy as JwtStrategy, ExtractJwt } from "passport-jwt";
import { Strategy as GoogleStrategy } from "passport-google-oauth20";
import type { Request } from "express";
import { env } from "@config/env";
import { prisma } from "@config/database";
import { logger } from "@common/logger";
import type { JwtPayload } from "@common/types";

const cookieExtractor = (req: Request): string | null => {
  if (req.cookies && typeof req.cookies === "object") {
    const token = (req.cookies as Record<string, string>)["access_token"];
    return token ?? null;
  }
  return null;
};

export function configurePassport(): void {
  passport.use(
    new JwtStrategy(
      {
        jwtFromRequest: ExtractJwt.fromExtractors([
          cookieExtractor,
          ExtractJwt.fromAuthHeaderAsBearerToken(),
        ]),
        secretOrKey: env.JWT_ACCESS_SECRET,
        passReqToCallback: false,
      },
      async (payload: JwtPayload, done) => {
        try {
          const user = await prisma.user.findUnique({
            where: { id: payload.sub, isActive: true, deletedAt: null },
            select: { id: true, email: true, name: true, isActive: true, deletedAt: true },
          });

          if (!user) return done(null, false);
          return done(null, payload);
        } catch (err) {
          logger.error({ err }, "Passport JWT strategy error");
          return done(err as Error, false);
        }
      },
    ),
  );

  if (env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET && env.GOOGLE_CALLBACK_URL) {
    passport.use(
      new GoogleStrategy(
        {
          clientID: env.GOOGLE_CLIENT_ID,
          clientSecret: env.GOOGLE_CLIENT_SECRET,
          callbackURL: env.GOOGLE_CALLBACK_URL,
          scope: ["profile", "email"],
        },
        (_accessToken, _refreshToken, profile, done) => {
          // We pass the raw Google profile here; auth.controller resolves the actual user
          done(null, profile as unknown as Express.User);
        },
      ),
    );
  }
}
