import { test, expect } from "@playwright/test";
import { loginUser, logoutUser, registerUser, uniqueEmail, E2E_PASSWORD } from "./helpers/auth";

test.describe("Auth", () => {
  test("registers a new account and lands on the dashboard", async ({ page }) => {
    await registerUser(page, { name: "Auth E2E User" });
  });

  test("logs out and logs back in", async ({ page }) => {
    const { name, email } = await registerUser(page, { name: "Logout E2E User" });

    await logoutUser(page, name);
    await loginUser(page, email, E2E_PASSWORD);
    await expect(page.getByText(/Welcome back/)).toBeVisible();
  });

  test("rejects invalid login credentials", async ({ page }) => {
    await page.goto("/login");
    await page.getByLabel("Email address").fill(uniqueEmail("missing"));
    await page.locator("#login-password").fill(E2E_PASSWORD);
    await page.getByRole("button", { name: "Sign in" }).click();

    await expect(page.getByRole("alert")).toBeVisible();
    await expect(page).toHaveURL(/\/login/);
  });
});
