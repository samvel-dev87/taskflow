import { z } from "zod";
import { TaskCategory, TaskPriority } from "@prisma/client";

export const createTaskSchema = z.object({
  title: z
    .string({ required_error: "Title is required" })
    .trim()
    .min(2, "Title must be at least 2 characters")
    .max(200, "Title must not exceed 200 characters"),
  description: z.string().trim().max(5000, "Description must not exceed 5000 characters").optional(),
  columnId: z.string().uuid("Invalid column ID").optional(),
  priority: z.nativeEnum(TaskPriority).optional(),
  category: z.nativeEnum(TaskCategory).optional(),
  dueDate: z.string().optional(),
  assigneeId: z.string().uuid("Invalid assignee ID").optional(),
  parentTaskId: z.string().uuid("Invalid parent task ID").optional(),
});

export const updateTaskSchema = z.object({
  title: z.string().trim().min(2).max(200).optional(),
  description: z.string().trim().max(5000).nullable().optional(),
  columnId: z.string().uuid().optional(),
  priority: z.nativeEnum(TaskPriority).optional(),
  category: z.nativeEnum(TaskCategory).optional(),
  dueDate: z.string().nullable().optional(),
  isArchived: z.boolean().optional(),
  assigneeId: z.string().uuid("Invalid assignee ID").nullable().optional(),
  parentTaskId: z.string().uuid("Invalid parent task ID").nullable().optional(),
});

export const updateTaskColumnSchema = z.object({
  columnId: z.string().uuid("Invalid column ID"),
});

export const updateTaskPositionSchema = z.object({
  position: z.number({ required_error: "Position is required" }),
  columnId: z.string().uuid().optional(),
});

export const moveTaskSchema = z.object({
  columnId: z.string().uuid("Invalid column ID"),
  index: z.number().int().min(0, "Index must be 0 or greater"),
});

export const listTasksQuerySchema = z.object({
  page: z.coerce.number().int().positive().optional(),
  limit: z.coerce.number().int().positive().optional(),
  search: z.string().trim().optional(),
  columnId: z.string().uuid().optional(),
  priority: z.nativeEnum(TaskPriority).optional(),
  category: z.nativeEnum(TaskCategory).optional(),
  assigneeId: z.string().uuid().optional(),
  includeArchived: z
    .enum(["true", "false"])
    .optional()
    .transform((v) => v === "true"),
  rootOnly: z
    .enum(["true", "false"])
    .optional()
    .transform((v) => v !== "false"),
});

export const taskParamSchema = z.object({
  taskId: z.string().uuid("Invalid task ID"),
});

export const projectTaskParamSchema = z.object({
  id: z.string().uuid("Invalid workspace ID"),
  projectId: z.string().uuid("Invalid project ID"),
});

export const projectTaskIdParamSchema = z.object({
  id: z.string().uuid("Invalid workspace ID"),
  projectId: z.string().uuid("Invalid project ID"),
  taskId: z.string().uuid("Invalid task ID"),
});

/** @deprecated use updateTaskColumnSchema */
export const updateTaskStatusSchema = updateTaskColumnSchema;
