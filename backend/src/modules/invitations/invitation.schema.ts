import { z } from "zod";
import { Role } from "@prisma/client";

export const createInvitationSchema = z.object({
  email: z.string({ required_error: "Email is required" }).email("Invalid email address").toLowerCase().trim(),
  role: z.nativeEnum(Role).default(Role.MEMBER).optional(),
});

export const acceptInvitationSchema = z.object({
  token: z.string({ required_error: "Token is required" }).min(1, "Token is required"),
});

export const invitationTokenQuerySchema = z.object({
  token: z.string({ required_error: "Token is required" }).min(1, "Token is required"),
});

export const workspaceInvitationParamSchema = z.object({
  id: z.string().uuid("Invalid workspace ID"),
  invitationId: z.string().uuid("Invalid invitation ID"),
});

export const invitationIdParamSchema = z.object({
  invitationId: z.string().uuid("Invalid invitation ID"),
});

export const pendingByEmailQuerySchema = z.object({
  email: z.string({ required_error: "Email is required" }).email("Invalid email address").toLowerCase().trim(),
});
