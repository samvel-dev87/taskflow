-- Add project key prefix and per-project ticket counter
ALTER TABLE "projects" ADD COLUMN "key_prefix" VARCHAR(2);
ALTER TABLE "projects" ADD COLUMN "next_ticket_number" INTEGER NOT NULL DEFAULT 1;

-- Add per-task ticket number within a project
ALTER TABLE "tasks" ADD COLUMN "ticket_number" INTEGER;

-- Backfill project key prefixes (exactly 2 letters, unique per workspace)
DO $$
DECLARE
  r RECORD;
  prefix TEXT;
  c1 TEXT;
  c2 TEXT;
  attempt INT;
  exists_prefix BOOLEAN;
BEGIN
  FOR r IN SELECT id, name, "workspaceId" FROM projects ORDER BY "workspaceId", "createdAt" LOOP
    c1 := UPPER(SUBSTRING(REGEXP_REPLACE(r.name, '[^A-Za-z]', '', 'g') FROM 1 FOR 1));
    IF c1 IS NULL OR c1 = '' THEN
      c1 := 'P';
    END IF;

    c2 := UPPER(SUBSTRING(REGEXP_REPLACE(r.name, '[^A-Za-z]', '', 'g') FROM 2 FOR 1));
    IF c2 IS NULL OR c2 = '' THEN
      c2 := 'R';
    END IF;

    prefix := c1 || c2;
    attempt := 0;

    LOOP
      SELECT EXISTS(
        SELECT 1
        FROM projects
        WHERE "workspaceId" = r."workspaceId"
          AND key_prefix = prefix
          AND id <> r.id
      ) INTO exists_prefix;

      EXIT WHEN NOT exists_prefix;

      attempt := attempt + 1;
      prefix := c1 || CHR(65 + ((attempt - 1) % 26));
    END LOOP;

    UPDATE projects SET key_prefix = prefix WHERE id = r.id;
  END LOOP;
END $$;

-- Backfill ticket numbers for existing tasks (ordered by creation time per project)
WITH numbered AS (
  SELECT
    id,
    ROW_NUMBER() OVER (PARTITION BY "projectId" ORDER BY "createdAt" ASC) AS rn
  FROM tasks
)
UPDATE tasks t
SET ticket_number = n.rn
FROM numbered n
WHERE t.id = n.id;

-- Set next ticket number for each project
UPDATE projects p
SET next_ticket_number = COALESCE(sub.max_num, 0) + 1
FROM (
  SELECT "projectId", MAX(ticket_number) AS max_num
  FROM tasks
  GROUP BY "projectId"
) sub
WHERE p.id = sub."projectId";

ALTER TABLE "projects" ALTER COLUMN "key_prefix" SET NOT NULL;
ALTER TABLE "tasks" ALTER COLUMN "ticket_number" SET NOT NULL;

CREATE UNIQUE INDEX "projects_workspaceId_key_prefix_key" ON "projects"("workspaceId", "key_prefix");
CREATE UNIQUE INDEX "tasks_projectId_ticket_number_key" ON "tasks"("projectId", "ticket_number");
