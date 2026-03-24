import { test, expect } from "@playwright/test";

test.describe("Client Management", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/login");
    await page.fill('input[type="email"]', "admin@dsuperops.com");
    await page.fill('input[type="password"]', "password123");
    await page.click('button:has-text("Login")');
    await expect(page).toHaveURL("/dashboard");
  });

  test("should display clients list", async ({ page }) => {
    await page.goto("/clients");
    await expect(page.locator("text=Clients")).toBeVisible();
    await expect(page.locator("table")).toBeVisible();
  });

  test("should create new client", async ({ page }) => {
    await page.goto("/clients");
    await page.click('button:has-text("New Client")');

    await page.fill('input[name="name"]', "Test Company Inc");
    await page.fill('input[name="email"]', "contact@testcompany.com");
    await page.fill('input[name="phone"]', "+1-555-0100");
    await page.fill('input[name="website"]', "https://testcompany.com");
    await page.selectOption('select[name="timezone"]', "America/New_York");

    await page.click('button:has-text("Create")');
    await expect(page.locator("text=Client created")).toBeVisible();
  });

  test("should view client details", async ({ page }) => {
    await page.goto("/clients");
    await page.click("tr >> first");

    await expect(page.locator("text=Client Details")).toBeVisible();
    await expect(page.locator("text=Contacts")).toBeVisible();
    await expect(page.locator("text=Contracts")).toBeVisible();
  });

  test("should update client information", async ({ page }) => {
    await page.goto("/clients");
    await page.click("tr >> first");
    await page.click('button:has-text("Edit")');

    await page.fill('input[name="name"]', "Updated Company Name");
    await page.click('button:has-text("Save")');

    await expect(page.locator("text=Client updated")).toBeVisible();
  });

  test("should add client contact", async ({ page }) => {
    await page.goto("/clients");
    await page.click("tr >> first");

    await page.click('button:has-text("Add Contact")');
    await page.fill('input[name="contactName"]', "John Doe");
    await page.fill('input[name="contactEmail"]', "john@testcompany.com");
    await page.fill('input[name="contactPhone"]', "+1-555-0101");
    await page.fill('input[name="contactTitle"]', "IT Manager");

    await page.click('button:has-text("Add Contact")');
    await expect(page.locator("text=Contact added")).toBeVisible();
  });

  test("should view client contracts", async ({ page }) => {
    await page.goto("/clients");
    await page.click("tr >> first");
    await page.click('a:has-text("Contracts")');

    await expect(page.locator("text=Active Contracts")).toBeVisible();
  });

  test("should create client contract", async ({ page }) => {
    await page.goto("/clients");
    await page.click("tr >> first");
    await page.click('button:has-text("New Contract")');

    await page.fill('input[name="contractName"]', "Managed Services");
    await page.selectOption('select[name="contractType"]', "MANAGED_SERVICES");
    await page.fill('input[name="contractValue"]', "5000");
    await page.selectOption('select[name="billingCycle"]', "MONTHLY");
    await page.selectOption('select[name="supportLevel"]', "PREMIUM");

    await page.click('button:has-text("Create Contract")');
    await expect(page.locator("text=Contract created")).toBeVisible();
  });

  test("should view client assets", async ({ page }) => {
    await page.goto("/clients");
    await page.click("tr >> first");
    await page.click('a:has-text("Assets")');

    await expect(page.locator("text=Assets")).toBeVisible();
  });

  test("should view client tickets", async ({ page }) => {
    await page.goto("/clients");
    await page.click("tr >> first");
    await page.click('a:has-text("Tickets")');

    await expect(page.locator("text=Tickets")).toBeVisible();
  });

  test("should view client statistics", async ({ page }) => {
    await page.goto("/clients");
    await page.click("tr >> first");

    // Check for statistics
    await expect(page.locator("text=Total Tickets:")).toBeVisible();
    await expect(page.locator("text=Active Assets:")).toBeVisible();
    await expect(page.locator("text=Open Alerts:")).toBeVisible();
  });

  test("should filter clients by status", async ({ page }) => {
    await page.goto("/clients");
    await page.selectOption('select[name="statusFilter"]', "ACTIVE");

    await expect(page.locator("text=Active clients:")).toBeVisible();
  });

  test("should search clients", async ({ page }) => {
    await page.goto("/clients");
    await page.fill('input[name="search"]', "acme");
    await page.click('button:has-text("Search")');

    await expect(page.locator("table")).toBeVisible();
  });
});
