import { z } from "zod";

export const createBoardColumnSchema = z.object({
  name: z
    .string({ required_error: "Column name is required" })
    .trim()
    .min(1, "Column name is required")
    .max(50, "Column name must not exceed 50 characters"),
  color: z
    .string()
    .regex(/^#[0-9A-Fa-f]{6}$/, "Color must be a hex value like #6366f1")
    .optional(),
});

export const updateBoardColumnSchema = z.object({
  name: z.string().trim().min(1).max(50).optional(),
  color: z
    .string()
    .regex(/^#[0-9A-Fa-f]{6}$/, "Color must be a hex value like #6366f1")
    .optional(),
});

export const deleteBoardColumnSchema = z.object({
  moveToColumnId: z.string().uuid("Invalid column ID").optional(),
});

export const reorderBoardColumnsSchema = z.object({
  columnIds: z.array(z.string().uuid("Invalid column ID")).min(1, "At least one column required"),
});

export const boardColumnParamSchema = z.object({
  id: z.string().uuid("Invalid workspace ID"),
  projectId: z.string().uuid("Invalid project ID"),
  columnId: z.string().uuid("Invalid column ID"),
});

export const projectBoardColumnParamSchema = z.object({
  id: z.string().uuid("Invalid workspace ID"),
  projectId: z.string().uuid("Invalid project ID"),
});
