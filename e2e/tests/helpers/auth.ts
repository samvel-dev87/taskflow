import { expect, type Page } from "@playwright/test";

export const E2E_PASSWORD = "Password1";

export function uniqueEmail(prefix = "e2e"): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@example.com`;
}

export async function registerUser(
  page: Page,
  options: { name?: string; email?: string; password?: string } = {},
): Promise<{ name: string; email: string; password: string }> {
  const name = options.name ?? "E2E User";
  const email = options.email ?? uniqueEmail();
  const password = options.password ?? E2E_PASSWORD;

  await page.goto("/register");
  await page.getByLabel("Full name").fill(name);
  await page.getByLabel("Email address").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByLabel("Confirm password").fill(password);
  await page.getByRole("button", { name: "Create account" }).click();

  await expect(page).toHaveURL(/\/dashboard/);
  await expect(page.getByText(/Welcome back/)).toBeVisible();

  return { name, email, password };
}

export async function logoutUser(page: Page, userName: string): Promise<void> {
  await page.getByText(userName, { exact: true }).click();
  await page.getByText("Sign out").click();
  await expect(page).toHaveURL(/\/login/);
}

export async function loginUser(
  page: Page,
  email: string,
  password = E2E_PASSWORD,
): Promise<void> {
  await page.goto("/login");
  await page.getByLabel("Email address").fill(email);
  await page.locator("#login-password").fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/dashboard/);
}
