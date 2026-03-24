import { test, expect } from "@playwright/test";

test.describe("Asset Management", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/login");
    await page.fill('input[type="email"]', "admin@dsuperops.com");
    await page.fill('input[type="password"]', "password123");
    await page.click('button:has-text("Login")');
  });

  test("should display assets list", async ({ page }) => {
    await page.goto("/assets");
    await expect(page.locator("text=Assets")).toBeVisible();
    await expect(page.locator("table")).toBeVisible();
  });

  test("should filter assets by status", async ({ page }) => {
    await page.goto("/assets");
    await page.selectOption('select[name="statusFilter"]', "ONLINE");

    await expect(page.locator("text=Online Assets:")).toBeVisible();
  });

  test("should filter assets by type", async ({ page }) => {
    await page.goto("/assets");
    await page.selectOption('select[name="typeFilter"]', "SERVER");

    await expect(page.locator("text=Servers:")).toBeVisible();
  });

  test("should view asset details", async ({ page }) => {
    await page.goto("/assets");
    await page.click("tr >> first");

    await expect(page.locator("text=Asset Details")).toBeVisible();
    await expect(page.locator("text=Telemetry")).toBeVisible();
  });

  test("should display real-time telemetry", async ({ page }) => {
    await page.goto("/assets");
    await page.click("tr >> first");

    // Check for telemetry metrics
    await expect(page.locator("text=CPU Usage:")).toBeVisible();
    await expect(page.locator("text=Memory Usage:")).toBeVisible();
    await expect(page.locator("text=Disk Usage:")).toBeVisible();
  });

  test("should display asset alerts", async ({ page }) => {
    await page.goto("/assets");
    await page.click("tr >> first");

    // Navigate to alerts tab
    await page.click('a:has-text("Alerts")');
    await expect(page.locator("text=Active Alerts")).toBeVisible();
  });

  test("should search assets", async ({ page }) => {
    await page.goto("/assets");
    await page.fill('input[name="search"]', "server");
    await page.click('button:has-text("Search")');

    await expect(page.locator("table")).toBeVisible();
  });

  test("should view telemetry history", async ({ page }) => {
    await page.goto("/assets");
    await page.click("tr >> first");

    // Should display telemetry graph
    await expect(page.locator("canvas, svg")).toBeVisible();
  });

  test("should display asset status indicator", async ({ page }) => {
    await page.goto("/assets");

    // Check for status icons
    const statusElements = page.locator("[class*='status']");
    await expect(statusElements).toHaveCount({ greaterThan: 0 });
  });

  test("should filter by client", async ({ page }) => {
    await page.goto("/assets");
    await page.selectOption('select[name="clientFilter"]', "acme-corp");

    await expect(page.locator("table")).toBeVisible();
  });
});
