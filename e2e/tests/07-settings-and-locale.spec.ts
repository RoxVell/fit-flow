import { test, expect } from "../fixtures/base";

/**
 * Settings + locale persistence:
 *  - theme toggle applies / removes the `dark` class on <html>,
 *  - theme choice persists across reload,
 *  - locale persists across SPA navigation (not just reload).
 */

test.beforeEach(async ({ page }) => {
  await page.goto("/settings");
});

test("switching from the light system theme to dark persists across reload", async ({ page }) => {
  const html = page.locator("html");
  await expect(html).not.toHaveClass(/\bdark\b/);
  await page.getByRole("button", { name: "Dark", exact: true }).click();
  await expect(html).toHaveClass(/\bdark\b/);
  await page.reload();
  await expect(html).toHaveClass(/\bdark\b/);
});

test("locale persists across SPA navigation, not just reload", async ({ page }) => {
  // Switch to Russian.
  await page.getByRole("button", { name: /^RU$/i }).click();
  await expect(page.getByRole("heading", { name: /Настройки/i })).toBeVisible();

  // The greeting and bottom navigation should both reflect the new locale.
  await page.getByRole("navigation").getByRole("link", { name: /Главная/i }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
  await expect(page.getByRole("heading", { name: "Привет, Антон!" })).toBeVisible();

  // Navigate again to a different tab to confirm the locale sticks.
  await page
    .getByRole("navigation")
    .getByRole("link", { name: /Программы/i })
    .click();
  await expect(page).toHaveURL(/\/programs\/library$/);
  await expect(page.getByRole("heading", { name: /Программы/i, level: 1 })).toBeVisible();
});
