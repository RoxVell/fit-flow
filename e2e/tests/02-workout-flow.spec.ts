import { test, expect } from "../fixtures/base";
import { startWorkout, logFirstSet, seedPreviousSet, finishWorkout } from "../fixtures/workout";

test("workout plan lists the seeded PPL session and shows start button", async ({ page }) => {
  await page.goto("/workout");

  // Page heading.
  await expect(page.getByRole("heading", { name: /^Workout$/i })).toBeVisible();
  // The seeded PPL program is visible in the program summary line.
  await expect(page.getByText(/PPL/).first()).toBeVisible();

  // Today's marker is independent of the selected training day on rest days.
  await expect(page.getByRole("button", { name: /today/i }).and(page.locator('[aria-current="date"]'))).toBeVisible();
  // Exercise count is rendered (e.g. "5 exercises").
  await expect(page.getByText(/\d+\s+exercises/i).first()).toBeVisible();

  // The start button is enabled when a session is selected.
  await expect(page.getByRole("button", { name: /start workout/i })).toBeEnabled();
});

test("change-day picker lets the user pick a different session", async ({ page }) => {
  await page.goto("/workout");

  // The session card is a button that opens the change-day dialog.
  // It contains a session name, the day-of-week label, and the exercise count.
  const sessionCard = page.getByRole("button").filter({ hasText: /exercises/i }).first();
  await expect(sessionCard).toBeVisible();
  await sessionCard.click();

  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  // Dialog title is the localized "Change Day" string.
  await expect(page.getByText(/change day/i).first()).toBeVisible();

  const otherSession = dialog.getByRole("button", { name: /exercises/i })
    .filter({ hasNotText: /Today/i }).first();
  const nextName = await otherSession.locator("p").first().innerText();
  await otherSession.click();
  await expect(dialog).toBeHidden();
  await expect(sessionCard).toContainText(nextName);
});

test("user can start a workout, log a set, and finish the session", async ({ page }) => {
  await startWorkout(page);
  await seedPreviousSet(page);
  await logFirstSet(page);
  await finishWorkout(page);
  await expect(page.getByText("Was 50 kg", { exact: true })).toBeVisible();
  await expect(page.getByText("+10 kg · +20%", { exact: true })).toBeVisible();
});

test("the summary lists completed sets when no record was beaten", async ({ page }) => {
  await startWorkout(page);
  await seedPreviousSet(page);
  await logFirstSet(page, "40", "6");
  await finishWorkout(page);

  const summary = page.getByRole("dialog", { name: "Workout saved" });
  await expect(summary.getByRole("heading", { name: "Completed sets" })).toBeVisible();
  await expect(summary.getByText("240 kg", { exact: true })).toBeVisible();
  await expect(summary.getByText("1 set · 240 kg", { exact: true })).toBeVisible();
});

test("the workout header opens the cardio log", async ({ page }) => {
  await page.goto("/workout");
  await page.getByRole("link", { name: "Cardio", exact: true }).click();
  await expect(page).toHaveURL(/\/workout\/cardio$/);
  await expect(page.getByText("No entries yet", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Back" }).click();
  await expect(page).toHaveURL(/\/workout$/);
});
