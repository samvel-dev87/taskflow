import type { Profile } from "passport-google-oauth20";
import { hashPassword, comparePassword, generateSecureToken, hashToken } from "@common/utils/hash.util";
import { signAccessToken, signRefreshToken, verifyRefreshToken } from "@common/utils/jwt.util";
import {
  enqueuePasswordResetEmail,
  enqueueVerificationEmail,
  enqueueWelcomeEmail,
} from "@jobs/enqueue";
import * as notificationService from "@modules/notifications/notification.service";
import { ConflictError, UnauthorizedError, BadRequestError, NotFoundError } from "@common/errors";
import { EMAIL_VERIFY_EXPIRES_IN_MS, PASSWORD_RESET_EXPIRES_IN_MS } from "@common/constants";
import * as authRepository from "./auth.repository";
import type {
  RegisterDto,
  LoginDto,
  ResetPasswordDto,
  AuthUserDto,
} from "./auth.types";

function toAuthUserDto(user: {
  id: string;
  name: string;
  email: string;
  avatarUrl: string | null;
  isEmailVerified: boolean;
  createdAt: Date;
}): AuthUserDto {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    avatarUrl: user.avatarUrl,
    isEmailVerified: user.isEmailVerified,
    createdAt: user.createdAt,
  };
}

export interface TokenPair {
  accessToken: string;
  refreshToken: string;
}

function buildTokenPair(userId: string, email: string, name: string): TokenPair {
  const accessPayload = { sub: userId, email, name };
  const refreshPayload = { sub: userId, email, name, jti: generateSecureToken() };
  return {
    accessToken: signAccessToken(accessPayload),
    refreshToken: signRefreshToken(refreshPayload),
  };
}

function getRefreshTokenExpiry(): Date {
  const expiry = new Date();
  expiry.setDate(expiry.getDate() + 7);
  return expiry;
}

export async function register(dto: RegisterDto): Promise<{ user: AuthUserDto; tokens: TokenPair }> {
  const existing = await authRepository.findUserByEmail(dto.email);
  if (existing) throw new ConflictError("An account with this email already exists");

  const hashedPassword = await hashPassword(dto.password);
  const rawToken = generateSecureToken();
  const tokenHash = hashToken(rawToken);
  const tokenExpires = new Date(Date.now() + EMAIL_VERIFY_EXPIRES_IN_MS);

  const user = await authRepository.createUser({
    name: dto.name,
    email: dto.email,
    password: hashedPassword,
    emailVerifyToken: tokenHash,
    emailVerifyExpires: tokenExpires,
  });

  await enqueueVerificationEmail({ to: user.email, name: user.name, token: rawToken });

  const tokens = buildTokenPair(user.id, user.email, user.name);
  await authRepository.createRefreshToken(user.id, tokens.refreshToken, getRefreshTokenExpiry());

  await notificationService.syncPendingInviteNotifications(user.id, user.email);
  await notificationService.syncPendingFriendRequestNotifications(user.id);

  return { user: toAuthUserDto(user), tokens };
}

export async function login(dto: LoginDto): Promise<{ user: AuthUserDto; tokens: TokenPair }> {
  const user = await authRepository.findUserByEmailWithPassword(dto.email);

  if (!user || !user.isActive || user.deletedAt) {
    throw new UnauthorizedError("Invalid email or password");
  }

  if (!user.password) {
    throw new UnauthorizedError("This account uses Google sign-in. Please use Google to log in");
  }

  const isValid = await comparePassword(dto.password, user.password);
  if (!isValid) throw new UnauthorizedError("Invalid email or password");

  const tokens = buildTokenPair(user.id, user.email, user.name);
  await authRepository.createRefreshToken(user.id, tokens.refreshToken, getRefreshTokenExpiry());
  await authRepository.updateUser(user.id, { lastLoginAt: new Date() });

  await notificationService.syncPendingInviteNotifications(user.id, user.email);
  await notificationService.syncPendingFriendRequestNotifications(user.id);

  return { user: toAuthUserDto(user), tokens };
}

export async function logout(refreshToken: string): Promise<void> {
  if (refreshToken) {
    await authRepository.deleteRefreshToken(refreshToken);
  }
  void authRepository.deleteExpiredRefreshTokens();
}

export async function refreshTokens(oldRefreshToken: string): Promise<TokenPair> {
  let payload;
  try {
    payload = verifyRefreshToken(oldRefreshToken);
  } catch {
    throw new UnauthorizedError("Invalid or expired refresh token");
  }

  const stored = await authRepository.findRefreshToken(oldRefreshToken);
  if (!stored || stored.expiresAt < new Date()) {
    throw new UnauthorizedError("Refresh token has been revoked or expired");
  }

  // Token rotation: invalidate old, issue new
  await authRepository.deleteRefreshToken(oldRefreshToken);

  const tokens = buildTokenPair(payload.sub, payload.email, payload.name);
  await authRepository.createRefreshToken(payload.sub, tokens.refreshToken, getRefreshTokenExpiry());

  return tokens;
}

export async function verifyEmail(rawToken: string): Promise<void> {
  const tokenHash = hashToken(rawToken);
  const user = await authRepository.findUserByEmailVerifyToken(tokenHash);

  if (!user) throw new BadRequestError("Verification link is invalid or has expired");

  // Idempotent: link may be clicked twice (e.g. React StrictMode double-fetch in dev)
  if (user.isEmailVerified) return;

  await authRepository.updateUser(user.id, {
    isEmailVerified: true,
    // Keep token until expiry so repeat clicks succeed without error
  });

  await enqueueWelcomeEmail({ to: user.email, name: user.name });
}

export async function resendVerificationEmail(userId: string): Promise<void> {
  const user = await authRepository.findFullUserById(userId);
  if (!user) throw new NotFoundError("User not found");
  if (user.isEmailVerified) throw new BadRequestError("Email is already verified");

  const rawToken = generateSecureToken();
  const tokenHash = hashToken(rawToken);
  const tokenExpires = new Date(Date.now() + EMAIL_VERIFY_EXPIRES_IN_MS);

  await authRepository.updateUser(user.id, {
    emailVerifyToken: tokenHash,
    emailVerifyExpires: tokenExpires,
  });

  await enqueueVerificationEmail({ to: user.email, name: user.name, token: rawToken });
}

export async function forgotPassword(email: string): Promise<void> {
  const user = await authRepository.findUserByEmail(email);

  // Always return success to prevent email enumeration
  if (!user) return;

  const rawToken = generateSecureToken();
  const tokenHash = hashToken(rawToken);
  const tokenExpires = new Date(Date.now() + PASSWORD_RESET_EXPIRES_IN_MS);

  await authRepository.updateUser(user.id, {
    passwordResetToken: tokenHash,
    passwordResetExpires: tokenExpires,
  });

  await enqueuePasswordResetEmail({ to: user.email, name: user.name, token: rawToken });
}

export async function resetPassword(dto: ResetPasswordDto): Promise<void> {
  const tokenHash = hashToken(dto.token);
  const user = await authRepository.findUserByPasswordResetToken(tokenHash);

  if (!user) throw new BadRequestError("Password reset link is invalid or has expired");

  const hashedPassword = await hashPassword(dto.password);

  await authRepository.updateUser(user.id, {
    password: hashedPassword,
    passwordResetToken: null,
    passwordResetExpires: null,
  });

  // Invalidate all sessions after password reset
  await authRepository.deleteAllUserRefreshTokens(user.id);
}

export async function getMe(userId: string): Promise<AuthUserDto> {
  const user = await authRepository.findUserById(userId);
  if (!user) throw new NotFoundError("User not found");
  return toAuthUserDto(user);
}

export async function handleGoogleAuth(
  profile: Profile,
): Promise<{ user: AuthUserDto; tokens: TokenPair; isNew: boolean }> {
  const googleId = profile.id;
  const email = profile.emails?.[0]?.value;
  const name = profile.displayName ?? `${profile.name?.givenName ?? ""} ${profile.name?.familyName ?? ""}`.trim();
  const avatarUrl = profile.photos?.[0]?.value ?? null;

  if (!email) throw new BadRequestError("Could not retrieve email from Google account");

  // Try to find by Google ID first
  let user = await authRepository.findUserByGoogleId(googleId);
  let isNew = false;

  if (!user) {
    // Try to link existing account by email
    const existingByEmail = await authRepository.findUserByEmailWithPassword(email);

    if (existingByEmail) {
      user = await authRepository.updateUser(existingByEmail.id, { googleId, avatarUrl: avatarUrl ?? undefined });
    } else {
      user = await authRepository.createUser({
        name,
        email,
        googleId,
        avatarUrl: avatarUrl ?? undefined,
        isEmailVerified: true,
      });
      isNew = true;
    }
  }

  await authRepository.updateUser(user.id, { lastLoginAt: new Date() });

  const tokens = buildTokenPair(user.id, user.email, user.name);
  await authRepository.createRefreshToken(user.id, tokens.refreshToken, getRefreshTokenExpiry());

  await notificationService.syncPendingInviteNotifications(user.id, user.email);
  await notificationService.syncPendingFriendRequestNotifications(user.id);

  return { user: toAuthUserDto(user), tokens, isNew };
}
