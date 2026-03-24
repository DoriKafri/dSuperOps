import { test, expect } from "@playwright/test";

test.describe("Authentication", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/login");
  });

  test("should display login page", async ({ page }) => {
    // Test: Verify login page elements are visible
    await expect(page.locator('input[type="email"]')).toBeVisible();
    await expect(page.locator('input[type="password"]')).toBeVisible();
    await expect(page.locator('button:has-text("Login")')).toBeVisible();
  });

  test("should show error for invalid credentials", async ({ page }) => {
    // Test: Login with invalid email/password
    await page.fill('input[type="email"]', "invalid@test.com");
    await page.fill('input[type="password"]', "wrongpassword");
    await page.click('button:has-text("Login")');

    // Verify error message appears
    await expect(page.locator("text=Invalid credentials")).toBeVisible();
  });

  test("should successfully login with valid credentials", async ({ page }) => {
    // Test: Login with valid credentials
    await page.fill('input[type="email"]', "admin@dsuperops.com");
    await page.fill('input[type="password"]', "password123");
    await page.click('button:has-text("Login")');

    // Verify redirect to dashboard
    await expect(page).toHaveURL("/dashboard");
    await expect(page.locator("text=Dashboard")).toBeVisible();
  });

  test("should require email field", async ({ page }) => {
    // Test: Try submitting without email
    await page.fill('input[type="password"]', "password123");
    await page.click('button:has-text("Login")');

    // Verify validation error
    await expect(page.locator("text=Email is required")).toBeVisible();
  });

  test("should require password field", async ({ page }) => {
    // Test: Try submitting without password
    await page.fill('input[type="email"]', "admin@dsuperops.com");
    await page.click('button:has-text("Login")');

    // Verify validation error
    await expect(page.locator("text=Password is required")).toBeVisible();
  });

  test("should show remember me checkbox", async ({ page }) => {
    // Test: Verify remember me option exists
    const checkbox = page.locator('input[type="checkbox"]');
    await expect(checkbox).toBeVisible();
  });

  test("should have forgot password link", async ({ page }) => {
    // Test: Verify forgot password link
    const link = page.locator('a:has-text("Forgot Password?")');
    await expect(link).toBeVisible();
  });

  test("should logout successfully", async ({ page, context }) => {
    // Test: Login and then logout
    await page.fill('input[type="email"]', "admin@dsuperops.com");
    await page.fill('input[type="password"]', "password123");
    await page.click('button:has-text("Login")');
    await expect(page).toHaveURL("/dashboard");

    // Click logout
    await page.click("button[aria-label='User menu']");
    await page.click('a:has-text("Logout")');

    // Verify redirect to login
    await expect(page).toHaveURL("/login");
  });

  test("should persist session on page reload", async ({ page }) => {
    // Test: Verify session persists
    await page.fill('input[type="email"]', "admin@dsuperops.com");
    await page.fill('input[type="password"]', "password123");
    await page.click('button:has-text("Login")');
    await expect(page).toHaveURL("/dashboard");

    // Reload page
    await page.reload();

    // Verify still logged in
    await expect(page).toHaveURL("/dashboard");
  });
});
