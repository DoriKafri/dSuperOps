import { test, expect } from "@playwright/test";

test.describe("Ticketing System", () => {
  test.beforeEach(async ({ page }) => {
    // Login before each test
    await page.goto("/login");
    await page.fill('input[type="email"]', "admin@dsuperops.com");
    await page.fill('input[type="password"]', "password123");
    await page.click('button:has-text("Login")');
    await expect(page).toHaveURL("/dashboard");
  });

  test("should display tickets list", async ({ page }) => {
    // Test: Navigate to tickets and verify list is displayed
    await page.goto("/tickets");
    await expect(page.locator("text=Tickets")).toBeVisible();
    await expect(page.locator("table")).toBeVisible();
  });

  test("should create a new ticket", async ({ page }) => {
    // Test: Create new ticket
    await page.goto("/tickets");
    await page.click('button:has-text("New Ticket")');

    // Fill form
    await page.fill('input[name="title"]', "Test Ticket");
    await page.fill('textarea[name="description"]', "This is a test ticket");
    await page.selectOption('select[name="priority"]', "HIGH");
    await page.click('button:has-text("Create")');

    // Verify success
    await expect(page.locator("text=Ticket created successfully")).toBeVisible();
  });

  test("should assign ticket to technician", async ({ page }) => {
    // Test: Assign ticket to a user
    await page.goto("/tickets");
    await page.click("tr >> first");
    await page.click('button:has-text("Assign")');

    await page.selectOption('select[name="assignee"]', "technician@dsuperops.com");
    await page.click('button:has-text("Assign")');

    // Verify assignment
    await expect(page.locator("text=Ticket assigned")).toBeVisible();
  });

  test("should update ticket status", async ({ page }) => {
    // Test: Change ticket status
    await page.goto("/tickets");
    await page.click("tr >> first");

    await page.selectOption('select[name="status"]', "IN_PROGRESS");
    await page.click('button:has-text("Update")');

    // Verify update
    await expect(page.locator("text=Status updated")).toBeVisible();
  });

  test("should add comment to ticket", async ({ page }) => {
    // Test: Add comment
    await page.goto("/tickets");
    await page.click("tr >> first");

    await page.fill('textarea[name="comment"]', "This is a test comment");
    await page.click('button:has-text("Add Comment")');

    // Verify comment appears
    await expect(page.locator("text=This is a test comment")).toBeVisible();
  });

  test("should close ticket", async ({ page }) => {
    // Test: Close/resolve ticket
    await page.goto("/tickets");
    await page.click("tr >> first");

    await page.click('button:has-text("Resolve")');
    await page.fill('textarea[name="resolution"]', "Issue resolved");
    await page.click('button:has-text("Close Ticket")');

    // Verify closure
    await expect(page.locator("text=Ticket closed")).toBeVisible();
  });

  test("should filter tickets by status", async ({ page }) => {
    // Test: Filter by status
    await page.goto("/tickets");
    await page.selectOption('select[name="statusFilter"]', "OPEN");

    // Verify filtered results
    await expect(page.locator("text=Open tickets:")).toBeVisible();
  });

  test("should filter tickets by priority", async ({ page }) => {
    // Test: Filter by priority
    await page.goto("/tickets");
    await page.selectOption('select[name="priorityFilter"]', "CRITICAL");

    // Verify filtered results
    await expect(page.locator("text=Critical tickets:")).toBeVisible();
  });

  test("should search tickets", async ({ page }) => {
    // Test: Search functionality
    await page.goto("/tickets");
    await page.fill('input[name="search"]', "test");
    await page.click('button:has-text("Search")');

    // Verify results
    await expect(page.locator("table")).toBeVisible();
  });

  test("should merge duplicate tickets", async ({ page }) => {
    // Test: Merge tickets
    await page.goto("/tickets");

    // Select two tickets
    await page.click("input[type='checkbox'] >> first");
    await page.click("input[type='checkbox'] >> nth=1");

    await page.click('button:has-text("Merge")');
    await page.selectOption('select[name="targetTicket"]', "TKT-001");
    await page.click('button:has-text("Merge")');

    // Verify merge
    await expect(page.locator("text=Tickets merged")).toBeVisible();
  });

  test("should display SLA status", async ({ page }) => {
    // Test: Verify SLA information
    await page.goto("/tickets");
    await page.click("tr >> first");

    // Check for SLA elements
    await expect(page.locator("text=SLA Due")).toBeVisible();
  });
});
