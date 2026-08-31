-- Single assignee + parent/child tasks

ALTER TABLE "tasks" ADD COLUMN "assigneeId" TEXT;
ALTER TABLE "tasks" ADD COLUMN "parentTaskId" TEXT;

-- Migrate first assignee from join table (earliest assigned)
UPDATE "tasks" t
SET "assigneeId" = (
  SELECT ta."userId"
  FROM "task_assignees" ta
  WHERE ta."taskId" = t."id"
  ORDER BY ta."assignedAt" ASC
  LIMIT 1
);

DROP TABLE IF EXISTS "task_assignees";

ALTER TABLE "tasks" ADD CONSTRAINT "tasks_assigneeId_fkey"
  FOREIGN KEY ("assigneeId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "tasks" ADD CONSTRAINT "tasks_parentTaskId_fkey"
  FOREIGN KEY ("parentTaskId") REFERENCES "tasks"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE INDEX "tasks_assigneeId_idx" ON "tasks"("assigneeId");
CREATE INDEX "tasks_parentTaskId_idx" ON "tasks"("parentTaskId");
