import { z } from "zod";

export const listAttachmentsQuerySchema = z.object({
  page: z.coerce.number().int().positive().optional(),
  limit: z.coerce.number().int().positive().optional(),
});

export const attachmentParamSchema = z.object({
  attachmentId: z.string().uuid("Invalid attachment ID"),
});
