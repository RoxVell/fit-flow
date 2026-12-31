import { test, expect } from "../fixtures/base";

test.beforeEach(async ({ page }) => {
  await page.goto("/progress");
});

test("progress page opens the general tab and shows the muscle load heatmap", async ({ page }) => {
  await expect(page.getByRole("heading", { name: /^Progress$/i })).toBeVisible();

  await expect(page.getByRole("tab", { name: /^General$/i })).toBeVisible();
  await expect(page.getByRole("tab", { name: /^Exercises$/i })).toBeVisible();
  await expect(page.getByRole("tab", { name: /^Body$/i })).toBeVisible();
  await expect(page.getByRole("tab", { name: "General" })).toHaveAttribute("aria-selected", "true");
  await expect(page.getByText(/^Muscle Load$/i)).toBeVisible();
});

test("body tab offers a single empty state before the first measurement", async ({ page }) => {
  await page.getByRole("tab", { name: /^Body$/i }).click();
  await expect(page.getByText(/log your first measurement/i)).toHaveCount(1);
  await expect(page.getByRole("button", { name: /log measurement/i })).toBeVisible();
});

test("exercises tab shows the no-data state on a fresh install", async ({ page }) => {
  await page.getByRole("tab", { name: /^Exercises$/i }).click();
  await expect(page.getByText(/your exercise results will appear here/i)).toBeVisible();
});
