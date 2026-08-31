import request from "supertest";
import { Role, TaskCategory, TaskPriority } from "@prisma/client";
import { createApp } from "../../app";
import { prisma } from "@config/database";

const app = createApp();
const AUTH = "/api/v1/auth";
const WORKSPACES = "/api/v1/workspaces";
const TASKS = "/api/v1/tasks";

function extractCookies(setCookieHeader: string | string[] | undefined): string {
  if (!setCookieHeader) return "";
  const cookies = Array.isArray(setCookieHeader) ? setCookieHeader : [setCookieHeader];
  return cookies.map((c) => c.split(";")[0]).join("; ");
}

describe("Tasks API", () => {
  const owner = {
    name: "Task Owner",
    email: `task-owner-${Date.now()}@example.com`,
    password: "Password1",
  };

  const viewer = {
    name: "Task Viewer",
    email: `task-viewer-${Date.now()}@example.com`,
    password: "Password1",
  };

  let ownerCookies = "";
  let viewerCookies = "";
  let ownerUserId = "";
  let workspaceId = "";
  let projectId = "";
  let taskId = "";
  let todoColumnId = "";
  let reviewColumnId = "";

  beforeAll(async () => {
    const ownerRes = await request(app).post(`${AUTH}/register`).send(owner);
    ownerCookies = extractCookies(ownerRes.headers["set-cookie"]);
    ownerUserId = ownerRes.body.data.user.id;

    const viewerRes = await request(app).post(`${AUTH}/register`).send(viewer);
    viewerCookies = extractCookies(viewerRes.headers["set-cookie"]);

    const wsRes = await request(app)
      .post(WORKSPACES)
      .set("Cookie", ownerCookies)
      .send({ name: "Tasks Workspace" })
      .expect(201);
    workspaceId = wsRes.body.data.workspace.id;

    await request(app)
      .post(`${WORKSPACES}/${workspaceId}/members`)
      .set("Cookie", ownerCookies)
      .send({ email: viewer.email, role: Role.VIEWER })
      .expect(201);

    const projectRes = await request(app)
      .post(`${WORKSPACES}/${workspaceId}/projects`)
      .set("Cookie", ownerCookies)
      .send({ name: "Sprint 1", keyPrefix: "SP" })
      .expect(201);
    projectId = projectRes.body.data.project.id;

    const columnsRes = await request(app)
      .get(`${WORKSPACES}/${workspaceId}/projects/${projectId}/board-columns`)
      .set("Cookie", ownerCookies)
      .expect(200);

    todoColumnId = columnsRes.body.data.columns.find((c: { name: string }) => c.name === "To Do").id;
    reviewColumnId = columnsRes.body.data.columns.find((c: { name: string }) => c.name === "Review").id;
  });

  afterAll(async () => {
    if (workspaceId) {
      await prisma.activityLog.deleteMany({ where: { workspaceId } });
      await prisma.task.deleteMany({ where: { projectId } });
      await prisma.projectBoardColumn.deleteMany({ where: { projectId } });
      await prisma.project.deleteMany({ where: { workspaceId } });
      await prisma.notification.deleteMany({
        where: { user: { email: { in: [owner.email, viewer.email] } } },
      });
      await prisma.workspaceMember.deleteMany({ where: { workspaceId } });
      await prisma.workspace.deleteMany({ where: { id: workspaceId } });
    }
    await prisma.refreshToken.deleteMany({
      where: { user: { email: { in: [owner.email, viewer.email] } } },
    });
    await prisma.user.deleteMany({ where: { email: { in: [owner.email, viewer.email] } } });
    await prisma.$disconnect();
  });

  it("creates a task with assignee", async () => {
    const res = await request(app)
      .post(`${WORKSPACES}/${workspaceId}/projects/${projectId}/tasks`)
      .set("Cookie", ownerCookies)
      .send({
        title: "Design login page",
        description: "Create mockups",
        priority: TaskPriority.HIGH,
        columnId: todoColumnId,
        category: TaskCategory.BUG,
        assigneeId: ownerUserId,
      })
      .expect(201);

    expect(res.body.data.task.title).toBe("Design login page");
    expect(res.body.data.task.category).toBe(TaskCategory.BUG);
    expect(res.body.data.task.columnId).toBe(todoColumnId);
    expect(res.body.data.task.assigneeId).toBe(ownerUserId);
    expect(res.body.data.task.assignee?.id).toBe(ownerUserId);
    expect(res.body.data.task.ticketNumber).toBe(1);
    expect(res.body.data.task.ticketKey).toBe("SP-1");
    taskId = res.body.data.task.id;
  });

  it("lists tasks for project", async () => {
    const res = await request(app)
      .get(`${WORKSPACES}/${workspaceId}/projects/${projectId}/tasks`)
      .set("Cookie", ownerCookies)
      .expect(200);

    expect(res.body.data.items.length).toBe(1);
  });

  it("filters tasks by category", async () => {
    await request(app)
      .post(`${WORKSPACES}/${workspaceId}/projects/${projectId}/tasks`)
      .set("Cookie", ownerCookies)
      .send({ title: "Add dark mode", category: TaskCategory.FEATURE })
      .expect(201);

    const res = await request(app)
      .get(`${WORKSPACES}/${workspaceId}/projects/${projectId}/tasks`)
      .set("Cookie", ownerCookies)
      .query({ category: TaskCategory.FEATURE })
      .expect(200);

    expect(res.body.data.items.length).toBe(1);
    expect(res.body.data.items[0].title).toBe("Add dark mode");
  });

  it("updates task category", async () => {
    const res = await request(app)
      .patch(`${TASKS}/${taskId}`)
      .set("Cookie", ownerCookies)
      .send({ category: TaskCategory.IMPROVEMENT })
      .expect(200);

    expect(res.body.data.task.category).toBe(TaskCategory.IMPROVEMENT);
  });

  it("gets task by id", async () => {
    const res = await request(app)
      .get(`${TASKS}/${taskId}`)
      .set("Cookie", ownerCookies)
      .expect(200);

    expect(res.body.data.task.id).toBe(taskId);
  });

  it("updates task column", async () => {
    const inProgressColumn = await request(app)
      .get(`${WORKSPACES}/${workspaceId}/projects/${projectId}/board-columns`)
      .set("Cookie", ownerCookies)
      .expect(200);

    const columnId = inProgressColumn.body.data.columns.find(
      (c: { name: string }) => c.name === "In Progress",
    ).id;

    const res = await request(app)
      .patch(`${TASKS}/${taskId}/status`)
      .set("Cookie", ownerCookies)
      .send({ columnId })
      .expect(200);

    expect(res.body.data.task.columnId).toBe(columnId);
  });

  it("rejects task creation from VIEWER", async () => {
    await request(app)
      .post(`${WORKSPACES}/${workspaceId}/projects/${projectId}/tasks`)
      .set("Cookie", viewerCookies)
      .send({ title: "Blocked task" })
      .expect(403);
  });

  it("allows viewer to list tasks", async () => {
    const res = await request(app)
      .get(`${WORKSPACES}/${workspaceId}/projects/${projectId}/tasks`)
      .set("Cookie", viewerCookies)
      .expect(200);

    expect(res.body.data.items.length).toBe(2);
  });

  it("moves a task to another column", async () => {
    const res = await request(app)
      .patch(`${TASKS}/${taskId}/move`)
      .set("Cookie", ownerCookies)
      .send({ columnId: reviewColumnId, index: 0 })
      .expect(200);

    expect(res.body.data.task.columnId).toBe(reviewColumnId);
    expect(res.body.data.task.position).toBeGreaterThan(0);
  });

  it("creates tasks for reordering within a column", async () => {
    await request(app)
      .post(`${WORKSPACES}/${workspaceId}/projects/${projectId}/tasks`)
      .set("Cookie", ownerCookies)
      .send({ title: "Task B", columnId: todoColumnId })
      .expect(201);

    const t3 = await request(app)
      .post(`${WORKSPACES}/${workspaceId}/projects/${projectId}/tasks`)
      .set("Cookie", ownerCookies)
      .send({ title: "Task C", columnId: todoColumnId })
      .expect(201);

    const moveRes = await request(app)
      .patch(`${TASKS}/${t3.body.data.task.id}/move`)
      .set("Cookie", ownerCookies)
      .send({ columnId: todoColumnId, index: 0 })
      .expect(200);

    expect(moveRes.body.data.task.columnId).toBe(todoColumnId);

    const listRes = await request(app)
      .get(`${WORKSPACES}/${workspaceId}/projects/${projectId}/tasks`)
      .set("Cookie", ownerCookies)
      .query({ columnId: todoColumnId })
      .expect(200);

    const titles = listRes.body.data.items.map((t: { title: string }) => t.title);
    expect(titles[0]).toBe("Task C");
    expect(titles).toContain("Task B");
  });

  it("rejects move from VIEWER", async () => {
    await request(app)
      .patch(`${TASKS}/${taskId}/move`)
      .set("Cookie", viewerCookies)
      .send({ columnId: todoColumnId, index: 0 })
      .expect(403);
  });

  it("creates a subtask under a parent task", async () => {
    const res = await request(app)
      .post(`${WORKSPACES}/${workspaceId}/projects/${projectId}/tasks`)
      .set("Cookie", ownerCookies)
      .send({
        title: "Subtask A",
        parentTaskId: taskId,
        assigneeId: ownerUserId,
      })
      .expect(201);

    expect(res.body.data.task.parentTaskId).toBe(taskId);
    expect(res.body.data.task.assigneeId).toBe(ownerUserId);
  });

  it("excludes subtasks from root task list by default", async () => {
    const res = await request(app)
      .get(`${WORKSPACES}/${workspaceId}/projects/${projectId}/tasks`)
      .set("Cookie", ownerCookies)
      .expect(200);

    const titles = res.body.data.items.map((t: { title: string }) => t.title);
    expect(titles).not.toContain("Subtask A");
  });

  it("returns subtasks when fetching parent task by id", async () => {
    const res = await request(app)
      .get(`${TASKS}/${taskId}`)
      .set("Cookie", ownerCookies)
      .expect(200);

    expect(res.body.data.task.subtaskCount).toBeGreaterThanOrEqual(1);
    expect(res.body.data.task.subtasks?.some((s: { title: string }) => s.title === "Subtask A")).toBe(
      true,
    );
  });

  it("searches tasks by ticket key", async () => {
    const res = await request(app)
      .get(`${WORKSPACES}/${workspaceId}/projects/${projectId}/tasks`)
      .set("Cookie", ownerCookies)
      .query({ search: "SP-1" })
      .expect(200);

    expect(res.body.data.items).toHaveLength(1);
    expect(res.body.data.items[0].ticketKey).toBe("SP-1");
  });

  it("updates task assignee", async () => {
    const res = await request(app)
      .patch(`${TASKS}/${taskId}`)
      .set("Cookie", ownerCookies)
      .send({ assigneeId: null })
      .expect(200);

    expect(res.body.data.task.assigneeId).toBeNull();
    expect(res.body.data.task.assignee).toBeNull();
  });

  it("soft deletes a task", async () => {
    await request(app).delete(`${TASKS}/${taskId}`).set("Cookie", ownerCookies).expect(204);
  });
});
