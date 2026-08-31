-- CreateTable
CREATE TABLE "project_board_columns" (
    "id" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "color" TEXT NOT NULL DEFAULT '#6366f1',
    "position" INTEGER NOT NULL,
    "isDone" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "project_board_columns_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "project_board_columns_projectId_idx" ON "project_board_columns"("projectId");

-- AddForeignKey
ALTER TABLE "project_board_columns" ADD CONSTRAINT "project_board_columns_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "projects"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Seed default columns for every existing project
INSERT INTO "project_board_columns" ("id", "projectId", "name", "color", "position", "isDone", "createdAt", "updatedAt")
SELECT
    gen_random_uuid()::text,
    p."id",
    cols.name,
    cols.color,
    cols.position,
    cols."isDone",
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
FROM "projects" p
CROSS JOIN (
    VALUES
        ('To Do', '#6366f1', 0, false),
        ('In Progress', '#3b82f6', 1, false),
        ('Review', '#f59e0b', 2, false),
        ('Done', '#22c55e', 3, true)
) AS cols(name, color, position, "isDone")
WHERE p."deletedAt" IS NULL;

-- Add columnId to tasks
ALTER TABLE "tasks" ADD COLUMN "columnId" TEXT;

-- Map legacy status values to new board columns
UPDATE "tasks" t
SET "columnId" = pbc."id"
FROM "project_board_columns" pbc
WHERE t."projectId" = pbc."projectId"
  AND (
    (t."status" = 'TODO' AND pbc."position" = 0)
    OR (t."status" = 'IN_PROGRESS' AND pbc."position" = 1)
    OR (t."status" = 'REVIEW' AND pbc."position" = 2)
    OR (t."status" = 'DONE' AND pbc."position" = 3)
  );

-- Fallback: assign first column for any task still missing columnId
UPDATE "tasks" t
SET "columnId" = (
    SELECT pbc."id"
    FROM "project_board_columns" pbc
    WHERE pbc."projectId" = t."projectId"
    ORDER BY pbc."position" ASC
    LIMIT 1
)
WHERE t."columnId" IS NULL;

ALTER TABLE "tasks" ALTER COLUMN "columnId" SET NOT NULL;

-- Drop legacy status column
DROP INDEX IF EXISTS "tasks_status_idx";
ALTER TABLE "tasks" DROP COLUMN "status";

-- DropEnum
DROP TYPE "TaskStatus";

-- CreateIndex
CREATE INDEX "tasks_columnId_idx" ON "tasks"("columnId");

-- AddForeignKey
ALTER TABLE "tasks" ADD CONSTRAINT "tasks_columnId_fkey" FOREIGN KEY ("columnId") REFERENCES "project_board_columns"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
