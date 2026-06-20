import { z } from "zod";
import { Role } from "@prisma/client";

export const createWorkspaceSchema = z.object({
  name: z
    .string({ required_error: "Name is required" })
    .trim()
    .min(2, "Name must be at least 2 characters")
    .max(80, "Name must not exceed 80 characters"),
  description: z
    .string()
    .trim()
    .max(500, "Description must not exceed 500 characters")
    .optional(),
});

export const updateWorkspaceSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Name must be at least 2 characters")
    .max(80, "Name must not exceed 80 characters")
    .optional(),
  description: z
    .string()
    .trim()
    .max(500, "Description must not exceed 500 characters")
    .nullable()
    .optional(),
  logoUrl: z.string().url("Invalid logo URL").nullable().optional(),
});

export const addMemberSchema = z.object({
  email: z.string({ required_error: "Email is required" }).email("Invalid email address").toLowerCase().trim(),
  role: z.nativeEnum(Role).default(Role.MEMBER).optional(),
});

export const updateMemberRoleSchema = z.object({
  role: z.nativeEnum(Role, { required_error: "Role is required" }),
});

export const listWorkspacesQuerySchema = z.object({
  page: z.coerce.number().int().positive().optional(),
  limit: z.coerce.number().int().positive().optional(),
  search: z.string().trim().optional(),
});

export const workspaceIdParamSchema = z.object({
  id: z.string().uuid("Invalid workspace ID"),
});

export const memberUserIdParamSchema = z.object({
  id: z.string().uuid("Invalid workspace ID"),
  userId: z.string().uuid("Invalid user ID"),
});
