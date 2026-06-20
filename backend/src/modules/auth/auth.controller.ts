import type { Request, Response } from "express";
import passport from "passport";
import type { Profile } from "passport-google-oauth20";
import * as authService from "./auth.service";
import type { RegisterDto, LoginDto, ForgotPasswordDto, ResetPasswordDto } from "./auth.types";
import { sendSuccess, sendCreated } from "@common/utils/api-response.util";
import { asyncHandler } from "@common/utils/async-handler.util";
import {
  ACCESS_TOKEN_COOKIE_OPTIONS,
  COOKIE_NAMES,
  REFRESH_TOKEN_COOKIE_OPTIONS,
} from "@common/constants";
import { env } from "@config/env";

function setAuthCookies(res: Response, accessToken: string, refreshToken: string): void {
  res.cookie(COOKIE_NAMES.ACCESS_TOKEN, accessToken, ACCESS_TOKEN_COOKIE_OPTIONS);
  res.cookie(COOKIE_NAMES.REFRESH_TOKEN, refreshToken, REFRESH_TOKEN_COOKIE_OPTIONS);
}

function clearAuthCookies(res: Response): void {
  res.clearCookie(COOKIE_NAMES.ACCESS_TOKEN, { path: "/" });
  res.clearCookie(COOKIE_NAMES.REFRESH_TOKEN, { path: "/" });
}

export const register = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const { user, tokens } = await authService.register(req.body as RegisterDto);
  setAuthCookies(res, tokens.accessToken, tokens.refreshToken);
  sendCreated(res, { user }, "Registration successful. Please verify your email.");
});

export const login = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const { user, tokens } = await authService.login(req.body as LoginDto);
  setAuthCookies(res, tokens.accessToken, tokens.refreshToken);
  sendSuccess(res, { user }, "Login successful");
});

export const logout = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const refreshToken = (req.cookies as Record<string, string>)[COOKIE_NAMES.REFRESH_TOKEN] ?? "";
  await authService.logout(refreshToken);
  clearAuthCookies(res);
  sendSuccess(res, null, "Logged out successfully");
});

export const refresh = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const refreshToken = (req.cookies as Record<string, string>)[COOKIE_NAMES.REFRESH_TOKEN];
  if (!refreshToken) {
    res.status(401).json({ success: false, message: "No refresh token provided" });
    return;
  }

  const tokens = await authService.refreshTokens(refreshToken);
  setAuthCookies(res, tokens.accessToken, tokens.refreshToken);
  sendSuccess(res, null, "Tokens refreshed successfully");
});

export const verifyEmail = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const { token } = req.query as { token: string };
  await authService.verifyEmail(token);
  sendSuccess(res, null, "Email verified successfully");
});

export const resendVerification = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  await authService.resendVerificationEmail(req.user!.sub);
  sendSuccess(res, null, "Verification email sent");
});

export const forgotPassword = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  await authService.forgotPassword((req.body as ForgotPasswordDto).email);
  sendSuccess(res, null, "If this email exists, a password reset link has been sent");
});

export const resetPassword = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  await authService.resetPassword(req.body as ResetPasswordDto);
  sendSuccess(res, null, "Password reset successfully. Please log in with your new password.");
});

export const getMe = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const user = await authService.getMe(req.user!.sub);
  sendSuccess(res, { user }, "User retrieved successfully");
});

export const googleCallback = (req: Request, res: Response): void => {
  passport.authenticate(
    "google",
    { session: false },
    async (
      err: Error | null,
      profile: Profile | false,
    ) => {
      if (err || !profile) {
        res.redirect(`${env.CLIENT_URL}/login?error=oauth_failed`);
        return;
      }

      try {
        const { tokens } = await authService.handleGoogleAuth(profile);
        setAuthCookies(res, tokens.accessToken, tokens.refreshToken);
        res.redirect(`${env.CLIENT_URL}/dashboard`);
      } catch {
        res.redirect(`${env.CLIENT_URL}/login?error=oauth_failed`);
      }
    },
  )(req, res, () => undefined);
};
