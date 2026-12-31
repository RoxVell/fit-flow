import { test, expect } from "../fixtures/base";
import { finishQuickWorkout, seedPreviousSet, startWorkout } from "../fixtures/workout";

test("exercises tab shows charts and history for the logged exercise", async ({
  page,
}) => {
  await finishQuickWorkout(page);
  await page.getByRole("button", { name: /^Done$/i }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
  await page.goto("/progress?tab=exercises");

  // The tab auto-selects the most-used exercise once usage counts exist.
  await expect(page.getByText(/no data yet/i)).toHaveCount(0, { timeout: 10_000 });
  await expect(page.getByRole("tab", { name: /1RM/i })).toBeVisible();
  await expect(page.getByRole("tab", { name: /volume/i })).toBeVisible();

  await page.getByRole("tab", { name: /^volume$/i }).click();
  await expect(page.getByText(/^exercise volume$/i)).toBeVisible();
  await expect(page.getByText(/^History · estimated 1RM$/i)).toBeVisible();
  await page.getByRole("button", { name: /expand all/i }).click();
  await expect(page.getByText(/60\s*kg\s*×\s*8/i).first()).toBeVisible({
    timeout: 10_000,
  });
});

test("body-part rows and the chart share the selected period's baseline", async ({ page }) => {
  await startWorkout(page);
  await seedPreviousSet(page, [
    { daysAgo: 56, weight: 30, reps: 10 },
    { daysAgo: 15, weight: 60, reps: 10 },
    { daysAgo: 2, weight: 90, reps: 10 },
  ]);
  await page.goto("/progress");

  const chart = page.getByRole("region", { name: "Progress by body part" });
  await chart.getByRole("button", { expanded: false }).click();
  await expect(chart.getByText("150%", { exact: true })).toBeVisible();
  await expect(chart.getByText("+50%", { exact: true })).toHaveCount(2);
  await chart.getByRole("button", { name: "All", exact: true }).click();
  await expect(chart.getByText("300%", { exact: true })).toBeVisible();
  await expect(chart.getByText("+200%", { exact: true })).toHaveCount(2);
  await chart.getByRole("button", { pressed: true }).filter({ hasNotText: /^All$/ }).click();
  await expect(chart.getByRole("button", { expanded: false })).toBeVisible();
  await expect(chart.getByText("300%", { exact: true })).toHaveCount(0);
});

test("estimated 1RM history compares consecutive sessions", async ({ page }) => {
  await startWorkout(page);
  await seedPreviousSet(page, [
    { daysAgo: 12, weight: 60, reps: 10 },
    { daysAgo: 8, weight: 90, reps: 10 },
    { daysAgo: 2, weight: 75, reps: 10 },
  ]);
  await page.goto("/progress?tab=exercises");

  const rows = page.getByRole("button", { expanded: false }).filter({ hasText: "kg" });
  await expect(rows).toHaveCount(3);
  await expect(rows.nth(0)).toContainText("-20.0 kg (-16.7%)");
  await expect(rows.nth(1)).toContainText("+40.0 kg (+50%)");
  await expect(rows.nth(2)).not.toContainText("%");
});
