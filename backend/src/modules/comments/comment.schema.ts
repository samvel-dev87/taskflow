import { z } from "zod";

export const createCommentSchema = z.object({
  content: z
    .string({ required_error: "Content is required" })
    .trim()
    .min(1, "Comment cannot be empty")
    .max(5000, "Comment must not exceed 5000 characters"),
});

export const updateCommentSchema = z.object({
  content: z
    .string({ required_error: "Content is required" })
    .trim()
    .min(1, "Comment cannot be empty")
    .max(5000, "Comment must not exceed 5000 characters"),
});

export const listCommentsQuerySchema = z.object({
  page: z.coerce.number().int().positive().optional(),
  limit: z.coerce.number().int().positive().optional(),
});

export const taskParamSchema = z.object({
  taskId: z.string().uuid("Invalid task ID"),
});

export const commentParamSchema = z.object({
  commentId: z.string().uuid("Invalid comment ID"),
});
