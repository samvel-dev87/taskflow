import { z } from "zod";

const hexColorRegex = /^#([0-9A-Fa-f]{6})$/;
const keyPrefixRegex = /^[A-Za-z]{2}$/;

const keyPrefixField = z
  .string({ required_error: "Key prefix is required" })
  .trim()
  .length(2, "Key prefix must be exactly 2 letters")
  .regex(keyPrefixRegex, "Key prefix must be exactly 2 letters (e.g. RE)")
  .transform((value) => value.toUpperCase());

export const createProjectSchema = z.object({
  name: z
    .string({ required_error: "Name is required" })
    .trim()
    .min(2, "Name must be at least 2 characters")
    .max(80, "Name must not exceed 80 characters"),
  keyPrefix: keyPrefixField,
  description: z
    .string()
    .trim()
    .max(500, "Description must not exceed 500 characters")
    .optional(),
  color: z
    .string()
    .regex(hexColorRegex, "Color must be a valid hex code (e.g. #6366f1)")
    .optional(),
});

export const updateProjectSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Name must be at least 2 characters")
    .max(80, "Name must not exceed 80 characters")
    .optional(),
  keyPrefix: keyPrefixField.optional(),
  description: z
    .string()
    .trim()
    .max(500, "Description must not exceed 500 characters")
    .nullable()
    .optional(),
  color: z
    .string()
    .regex(hexColorRegex, "Color must be a valid hex code (e.g. #6366f1)")
    .nullable()
    .optional(),
  isArchived: z.boolean().optional(),
});

export const listProjectsQuerySchema = z.object({
  page: z.coerce.number().int().positive().optional(),
  limit: z.coerce.number().int().positive().optional(),
  search: z.string().trim().optional(),
  includeArchived: z
    .enum(["true", "false"])
    .optional()
    .transform((v) => v === "true"),
});

export const projectParamSchema = z.object({
  id: z.string().uuid("Invalid workspace ID"),
  projectId: z.string().uuid("Invalid project ID"),
});
