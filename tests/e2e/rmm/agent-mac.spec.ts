import { test, expect } from "@playwright/test";

test.describe("RMM Agent - macOS", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/login");
    await page.fill('input[type="email"]', "admin@dsuperops.com");
    await page.fill('input[type="password"]', "password123");
    await page.click('button:has-text("Login")');
  });

  test("should display agent installation instructions for Mac", async ({ page }) => {
    await page.goto("/agents/install");

    await page.selectOption('select[name="os"]', "macOS");

    // Verify Mac installation steps appear
    await expect(page.locator("text=macOS Agent Installation")).toBeVisible();
    await expect(page.locator("text=Download Agent")).toBeVisible();
    await expect(page.locator("text=Run Installer")).toBeVisible();
  });

  test("should provide Mac agent download link", async ({ page }) => {
    await page.goto("/agents/install");

    await page.selectOption('select[name="os"]', "macOS");

    // Check for download button
    const downloadButton = page.locator('a:has-text("Download Agent")');
    await expect(downloadButton).toBeVisible();
    await expect(downloadButton).toHaveAttribute("href", /\.dmg|\.pkg/);
  });

  test("should show Mac system requirements", async ({ page }) => {
    await page.goto("/agents/install");

    await page.selectOption('select[name="os"]', "macOS");

    await expect(page.locator("text=macOS 10.14 or later")).toBeVisible();
    await expect(page.locator("text=Intel or Apple Silicon")).toBeVisible();
  });

  test("should display agent registration key", async ({ page }) => {
    await page.goto("/agents/install");

    // Copy registration key
    const regKey = page.locator("text=Registration Key:");
    await expect(regKey).toBeVisible();

    const copyButton = page.locator('button:has-text("Copy")').first();
    await expect(copyButton).toBeVisible();
  });

  test("should show command-line installation option for Mac", async ({ page }) => {
    await page.goto("/agents/install");

    await page.selectOption('select[name="os"]', "macOS");

    // Check for command-line installation
    await expect(page.locator("text=brew install dsuperops-agent")).toBeVisible();
  });

  test("should verify agent installation status", async ({ page }) => {
    await page.goto("/agents");

    // Look for agent with macOS status
    const macAgents = page.locator('tr:has-text("macOS")');
    await expect(macAgents).toHaveCount({ greaterThan: 0 });
  });

  test("should display Mac agent logs", async ({ page }) => {
    await page.goto("/agents");

    // Find Mac agent
    await page.click('tr:has-text("macOS") >> first');

    // Click logs tab
    await page.click('a:has-text("Logs")');

    // Verify logs appear
    await expect(page.locator("text=Agent Logs")).toBeVisible();
  });

  test("should dispatch command to Mac agent", async ({ page }) => {
    await page.goto("/agents");

    // Find Mac agent
    await page.click('tr:has-text("macOS") >> first');

    // Click action menu
    await page.click('button[aria-label="Actions"]');

    // Select a command
    await page.click('a:has-text("Run Command")');

    await page.fill('input[name="command"]', "system_profiler SPSoftwareDataType");
    await page.click('button:has-text("Execute")');

    // Verify command sent
    await expect(page.locator("text=Command sent")).toBeVisible();
  });

  test("should show Mac system information", async ({ page }) => {
    await page.goto("/agents");

    // Find Mac agent
    await page.click('tr:has-text("macOS") >> first');

    // Navigate to system info
    await page.click('a:has-text("System Info")');

    // Verify system information
    await expect(page.locator("text=OS Version:")).toBeVisible();
    await expect(page.locator("text=Processor:")).toBeVisible();
    await expect(page.locator("text=Memory:")).toBeVisible();
  });

  test("should update Mac agent", async ({ page }) => {
    await page.goto("/agents");

    // Find Mac agent
    await page.click('tr:has-text("macOS") >> first');

    // Check for update button
    const updateButton = page.locator('button:has-text("Update Agent")');

    if (await updateButton.isVisible()) {
      await updateButton.click();
      await expect(page.locator("text=Update scheduled")).toBeVisible();
    }
  });
});
