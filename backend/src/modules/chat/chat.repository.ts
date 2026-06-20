import type { Prisma } from "@prisma/client";
import { prisma } from "@config/database";
import type { ChatCallOutcome, ChatCallType } from "@prisma/client";

const userSelect = {
  id: true,
  name: true,
  email: true,
  avatarUrl: true,
} as const;

const participantInclude = {
  user: { select: userSelect },
} satisfies Prisma.ChatParticipantInclude;

const messageInclude = {
  sender: { select: userSelect },
} satisfies Prisma.ChatMessageInclude;

export async function isParticipant(conversationId: string, userId: string): Promise<boolean> {
  const count = await prisma.chatParticipant.count({
    where: { conversationId, userId },
  });
  return count > 0;
}

export async function findDirectConversation(userId1: string, userId2: string) {
  const conversations = await prisma.chatConversation.findMany({
    where: {
      type: "DIRECT",
      AND: [
        { participants: { some: { userId: userId1 } } },
        { participants: { some: { userId: userId2 } } },
      ],
    },
    include: {
      participants: { include: participantInclude },
      messages: {
        where: { deletedAt: null },
        orderBy: { createdAt: "desc" },
        take: 1,
        include: messageInclude,
      },
    },
  });

  return conversations.find((c) => c.participants.length === 2) ?? null;
}

export async function findConversationById(conversationId: string) {
  return prisma.chatConversation.findUnique({
    where: { id: conversationId },
    include: {
      participants: { include: participantInclude },
      messages: {
        where: { deletedAt: null },
        orderBy: { createdAt: "desc" },
        take: 1,
        include: messageInclude,
      },
    },
  });
}

export async function listConversationsForUser(userId: string) {
  return prisma.chatConversation.findMany({
    where: {
      participants: { some: { userId } },
    },
    include: {
      participants: { include: participantInclude },
      messages: {
        where: { deletedAt: null },
        orderBy: { createdAt: "desc" },
        take: 1,
        include: messageInclude,
      },
    },
    orderBy: { updatedAt: "desc" },
  });
}

export async function createDirectConversation(userId1: string, userId2: string) {
  return prisma.chatConversation.create({
    data: {
      type: "DIRECT",
      createdById: userId1,
      participants: {
        create: [{ userId: userId1 }, { userId: userId2 }],
      },
    },
    include: {
      participants: { include: participantInclude },
      messages: { take: 0, include: messageInclude },
    },
  });
}

export async function createGroupConversation(
  creatorId: string,
  name: string,
  memberIds: string[],
) {
  const uniqueMemberIds = [...new Set([creatorId, ...memberIds])];
  return prisma.chatConversation.create({
    data: {
      type: "GROUP",
      name,
      createdById: creatorId,
      participants: {
        create: uniqueMemberIds.map((userId) => ({ userId })),
      },
    },
    include: {
      participants: { include: participantInclude },
      messages: { take: 0, include: messageInclude },
    },
  });
}

export async function listMessages(
  conversationId: string,
  limit: number,
  cursor?: string,
) {
  return prisma.chatMessage.findMany({
    where: {
      conversationId,
      deletedAt: null,
      ...(cursor ? { createdAt: { lt: await getMessageCreatedAt(cursor) } } : {}),
    },
    include: messageInclude,
    orderBy: { createdAt: "desc" },
    take: limit,
  });
}

async function getMessageCreatedAt(messageId: string): Promise<Date> {
  const message = await prisma.chatMessage.findUnique({
    where: { id: messageId },
    select: { createdAt: true },
  });
  return message?.createdAt ?? new Date();
}

export async function createMessage(conversationId: string, senderId: string, content: string) {
  return prisma.$transaction(async (tx) => {
    const message = await tx.chatMessage.create({
      data: { conversationId, senderId, content, type: "TEXT" },
      include: messageInclude,
    });
    await tx.chatConversation.update({
      where: { id: conversationId },
      data: { updatedAt: new Date() },
    });
    return message;
  });
}

export async function findCallLogByCallId(callId: string) {
  return prisma.chatMessage.findFirst({
    where: { callId, type: "CALL", deletedAt: null },
    include: messageInclude,
  });
}

export async function createCallLogMessage(data: {
  conversationId: string;
  initiatorId: string;
  callId: string;
  callType: ChatCallType;
  callOutcome: ChatCallOutcome;
  callDurationSeconds?: number;
  content: string;
}) {
  return prisma.$transaction(async (tx) => {
    const message = await tx.chatMessage.create({
      data: {
        conversationId: data.conversationId,
        senderId: data.initiatorId,
        type: "CALL",
        content: data.content,
        callId: data.callId,
        callType: data.callType,
        callOutcome: data.callOutcome,
        callDurationSeconds: data.callDurationSeconds ?? null,
        callInitiatorId: data.initiatorId,
      },
      include: messageInclude,
    });
    await tx.chatConversation.update({
      where: { id: data.conversationId },
      data: { updatedAt: new Date() },
    });
    return message;
  });
}

export async function findMessageById(messageId: string) {
  return prisma.chatMessage.findUnique({
    where: { id: messageId },
    include: messageInclude,
  });
}

export async function updateMessage(messageId: string, content: string) {
  return prisma.chatMessage.update({
    where: { id: messageId },
    data: { content, editedAt: new Date() },
    include: messageInclude,
  });
}

export async function softDeleteMessage(messageId: string) {
  return prisma.chatMessage.update({
    where: { id: messageId },
    data: { deletedAt: new Date() },
    include: messageInclude,
  });
}

export async function markConversationRead(
  conversationId: string,
  userId: string,
  readAt: Date,
) {
  return prisma.chatParticipant.update({
    where: { conversationId_userId: { conversationId, userId } },
    data: { lastReadAt: readAt },
  });
}

export async function countUnreadMessages(conversationId: string, userId: string): Promise<number> {
  const participant = await prisma.chatParticipant.findUnique({
    where: { conversationId_userId: { conversationId, userId } },
    select: { lastReadAt: true },
  });

  return prisma.chatMessage.count({
    where: {
      conversationId,
      senderId: { not: userId },
      deletedAt: null,
      ...(participant?.lastReadAt ? { createdAt: { gt: participant.lastReadAt } } : {}),
    },
  });
}

export async function getParticipantUserIds(conversationId: string): Promise<string[]> {
  const participants = await prisma.chatParticipant.findMany({
    where: { conversationId },
    select: { userId: true },
  });
  return participants.map((p) => p.userId);
}

export async function findUserById(userId: string) {
  return prisma.user.findFirst({
    where: { id: userId, deletedAt: null, isActive: true },
    select: userSelect,
  });
}
