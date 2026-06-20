import { z } from "zod";

export const sendFriendRequestSchema = z
  .object({
    userId: z.string().uuid().optional(),
    email: z.string().email().optional(),
  })
  .refine((data) => data.userId || data.email, {
    message: "Either userId or email is required",
  });

export const respondFriendRequestSchema = z.object({
  action: z.enum(["accept", "decline"]),
});

export const friendRequestIdParamSchema = z.object({
  id: z.string().uuid(),
});

export const friendUserIdParamSchema = z.object({
  userId: z.string().uuid(),
});
