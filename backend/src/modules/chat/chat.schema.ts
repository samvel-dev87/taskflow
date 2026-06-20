import { z } from "zod";

export const createConversationSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("direct"),
    userId: z.string().uuid(),
  }),
  z.object({
    type: z.literal("group"),
    name: z.string().min(2).max(100),
    memberIds: z.array(z.string().uuid()).min(1).max(50),
  }),
]);

export const sendMessageSchema = z.object({
  content: z.string().min(1).max(5000),
});

export const editMessageSchema = z.object({
  content: z.string().min(1).max(5000),
});

export const markReadSchema = z.object({
  messageId: z.string().uuid().optional(),
});

export const conversationIdParamSchema = z.object({
  id: z.string().uuid(),
});

export const messageIdParamSchema = z.object({
  id: z.string().uuid(),
});

export const listMessagesQuerySchema = z.object({
  cursor: z.string().uuid().optional(),
  limit: z.string().optional(),
});
