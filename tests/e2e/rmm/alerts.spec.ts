import { test, expect } from "@playwright/test";

test.describe("Alerts System", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/login");
    await page.fill('input[type="email"]', "admin@dsuperops.com");
    await page.fill('input[type="password"]', "password123");
    await page.click('button:has-text("Login")');
  });

  test("should display active alerts", async ({ page }) => {
    await page.goto("/alerts");

    await expect(page.locator("text=Active Alerts")).toBeVisible();
    await expect(page.locator("table")).toBeVisible();
  });

  test("should filter alerts by severity", async ({ page }) => {
    await page.goto("/alerts");

    await page.selectOption('select[name="severityFilter"]', "CRITICAL");

    // Verify critical alerts displayed
    const rows = page.locator("tr:has-text('Critical')");
    await expect(rows).toHaveCount({ greaterThan: 0 });
  });

  test("should acknowledge alert", async ({ page }) => {
    await page.goto("/alerts");

    // Click first alert action
    await page.click("tr >> first");
    await page.click('button:has-text("Acknowledge")');

    // Verify acknowledged
    await expect(page.locator("text=Alert acknowledged")).toBeVisible();
  });

  test("should resolve alert", async ({ page }) => {
    await page.goto("/alerts");

    await page.click("tr >> first");
    await page.click('button:has-text("Resolve")');

    // Verify resolved
    await expect(page.locator("text=Alert resolved")).toBeVisible();
  });

  test("should escalate alert", async ({ page }) => {
    await page.goto("/alerts");

    await page.click("tr >> first");
    await page.click('button:has-text("Escalate")');

    // Verify escalated
    await expect(page.locator("text=Alert escalated")).toBeVisible();
  });

  test("should create ticket from alert", async ({ page }) => {
    await page.goto("/alerts");

    await page.click("tr >> first");

    const createTicketButton = page.locator('button:has-text("Create Ticket")');
    if (await createTicketButton.isVisible()) {
      await createTicketButton.click();
      await expect(page.locator("text=Ticket created")).toBeVisible();
    }
  });

  test("should filter alerts by status", async ({ page }) => {
    await page.goto("/alerts");

    await page.selectOption('select[name="statusFilter"]', "ACTIVE");

    // Verify filtered
    await expect(page.locator("text=Active:")).toBeVisible();
  });

  test("should search alerts", async ({ page }) => {
    await page.goto("/alerts");

    await page.fill('input[name="search"]', "CPU");
    await page.click('button:has-text("Search")');

    // Verify results
    await expect(page.locator("table")).toBeVisible();
  });

  test("should view alert details", async ({ page }) => {
    await page.goto("/alerts");

    await page.click("tr >> first");

    // Verify details panel
    await expect(page.locator("text=Alert Details")).toBeVisible();
    await expect(page.locator("text=Severity:")).toBeVisible();
    await expect(page.locator("text=Status:")).toBeVisible();
  });

  test("should view alert history", async ({ page }) => {
    await page.goto("/alerts");

    await page.click("tr >> first");
    await page.click('a:has-text("History")');

    // Verify history
    await expect(page.locator("text=Alert History")).toBeVisible();
  });

  test("should configure alert rules", async ({ page }) => {
    await page.goto("/settings/alerts");

    await expect(page.locator("text=Alert Rules")).toBeVisible();
    await expect(page.locator('button:has-text("New Rule")')).toBeVisible();
  });
});
