-- CreateEnum
CREATE TYPE "TaskCategory" AS ENUM ('BUG', 'FEATURE', 'IMPROVEMENT', 'TASK', 'CHORE');

-- AlterTable
ALTER TABLE "tasks" ADD COLUMN     "category" "TaskCategory" NOT NULL DEFAULT 'TASK';

-- CreateIndex
CREATE INDEX "tasks_category_idx" ON "tasks"("category");
