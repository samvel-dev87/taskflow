import { test, expect } from "@playwright/test";
import { registerUser } from "./helpers/auth";

test.describe("Workspace and task flow", () => {
  test("creates a workspace, project, and task", async ({ page }) => {
    await registerUser(page, { name: "Flow E2E User" });

    const workspaceName = `E2E Workspace ${Date.now()}`;
    const projectName = `E2E Project ${Date.now()}`;
    const taskTitle = `E2E Task ${Date.now()}`;

    await page.goto("/workspaces");
    await page.getByRole("button", { name: "Create workspace" }).click();
    await page.getByLabel("Workspace name").fill(workspaceName);
    await page.getByRole("dialog").getByRole("button", { name: "Create workspace" }).click();

    await expect(page.getByRole("heading", { name: workspaceName })).toBeVisible();

    await page.getByRole("link", { name: /Projects/ }).first().click();
    await expect(page).toHaveURL(/\/projects$/);

    await page.getByRole("button", { name: "New project" }).click();
    await page.getByLabel("Project name").fill(projectName);
    await page.getByRole("dialog").getByRole("button", { name: "Create project" }).click();

    await expect(page.getByRole("link", { name: projectName })).toBeVisible();

    await page.getByRole("link", { name: projectName }).click();
    await expect(page).toHaveURL(/\/tasks$/);

    await page.getByRole("button", { name: "New task" }).click();
    await page.getByLabel("Title").fill(taskTitle);
    await page.getByRole("dialog").getByRole("button", { name: "Create task" }).click();

    await expect(page.getByText(taskTitle)).toBeVisible();
  });
});
