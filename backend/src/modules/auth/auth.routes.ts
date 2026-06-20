import { Router } from "express";
import passport from "passport";
import * as authController from "./auth.controller";
import { authenticate } from "./auth.middleware";
import { validate } from "@common/middleware/validate.middleware";
import {
  registerSchema,
  loginSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  verifyEmailSchema,
} from "./auth.schema";

const router = Router();

// ─── Public routes ────────────────────────────────────────────────────────────
router.post("/register", validate(registerSchema), authController.register);
router.post("/login", validate(loginSchema), authController.login);
router.post("/logout", authController.logout);
router.post("/refresh", authController.refresh);
router.get("/verify-email", validate(verifyEmailSchema, "query"), authController.verifyEmail);
router.post("/resend-verification", authenticate, authController.resendVerification);
router.post("/forgot-password", validate(forgotPasswordSchema), authController.forgotPassword);
router.post("/reset-password", validate(resetPasswordSchema), authController.resetPassword);

// ─── Google OAuth ─────────────────────────────────────────────────────────────
router.get(
  "/google",
  passport.authenticate("google", {
    session: false,
    scope: ["profile", "email"],
  }),
);
router.get("/google/callback", authController.googleCallback);

// ─── Protected routes ─────────────────────────────────────────────────────────
router.get("/me", authenticate, authController.getMe);

export default router;
