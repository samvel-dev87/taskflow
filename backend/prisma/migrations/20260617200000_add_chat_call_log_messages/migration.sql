-- CreateEnum
CREATE TYPE "ChatMessageType" AS ENUM ('TEXT', 'CALL');
CREATE TYPE "ChatCallType" AS ENUM ('AUDIO', 'VIDEO');
CREATE TYPE "ChatCallOutcome" AS ENUM ('COMPLETED', 'REJECTED', 'MISSED', 'CANCELLED');

-- AlterTable
ALTER TABLE "chat_messages" ADD COLUMN "type" "ChatMessageType" NOT NULL DEFAULT 'TEXT';
ALTER TABLE "chat_messages" ADD COLUMN "callId" TEXT;
ALTER TABLE "chat_messages" ADD COLUMN "callType" "ChatCallType";
ALTER TABLE "chat_messages" ADD COLUMN "callOutcome" "ChatCallOutcome";
ALTER TABLE "chat_messages" ADD COLUMN "callDurationSeconds" INTEGER;
ALTER TABLE "chat_messages" ADD COLUMN "callInitiatorId" TEXT;
ALTER TABLE "chat_messages" ALTER COLUMN "content" SET DEFAULT '';

-- CreateIndex
CREATE INDEX "chat_messages_callId_idx" ON "chat_messages"("callId");
