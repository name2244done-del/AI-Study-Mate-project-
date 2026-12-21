import { expect, test } from "@playwright/test";

test("public home page renders the complete product landing page", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: /a little more support can change the way you learn/i })).toBeVisible();
  await expect(page.getByRole("navigation", { name: "Main navigation" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Institute sign in", exact: true })).toHaveAttribute("href", "/login");
  await expect(page.getByRole("heading", { name: /everything has a place in the learning journey/i })).toBeVisible();
  await expect(page.getByText(/institute-issued access/i).first()).toBeVisible();
});

test("login page exposes institute-issued email/password access only", async ({ page }) => {
  await page.goto("/login");
  await expect(page.getByRole("heading", { name: "Welcome back" })).toBeVisible();
  await expect(page.getByLabel("Email address")).toHaveAttribute("type", "email");
  await expect(page.getByLabel("Password")).toHaveAttribute("type", "password");
  await expect(page.getByRole("button", { name: "Sign in" })).toBeVisible();
  await expect(page.getByRole("link", { name: /forgot password/i })).toHaveAttribute("href", "/forgot-password");
  await expect(page.getByText(/public account registration is not available/i)).toBeVisible();
  await expect(page.getByRole("link", { name: /sign up|create account|register/i })).toHaveCount(0);
});

test("password recovery page renders the recovery form", async ({ page }) => {
  await page.goto("/forgot-password");
  await expect(page.getByRole("heading", { name: "Reset your password" })).toBeVisible();
  await expect(page.getByLabel("Email address")).toHaveAttribute("type", "email");
  await expect(page.getByRole("button", { name: "Send recovery link" })).toBeVisible();
});

test("unauthenticated visitors cannot open the dashboard", async ({ page }) => {
  await page.goto("/dashboard");
  await expect(page).toHaveURL(/\/login(?:\?|$)/);
  await expect(page.getByRole("heading", { name: "Welcome back" })).toBeVisible();
});

test("privacy page explains current AI and voice data handling", async ({ page }) => {
  await page.goto("/privacy");
  await expect(page.getByRole("heading", { name: /know what happens to your learning data/i })).toBeVisible();
  await expect(page.getByRole("heading", { name: "When a student uses AI Teacher" })).toBeVisible();
  await expect(page.getByText(/recent conversation context/i)).toBeVisible();
  await expect(page.getByRole("heading", { name: "Retention" })).toBeVisible();
  await expect(page.getByText(/automatic expiry schedule/i)).toBeVisible();
});
