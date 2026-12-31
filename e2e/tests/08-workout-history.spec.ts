import { test, expect } from "../fixtures/base";
import { readFile } from "node:fs/promises";
import {
  expandFirstHistoryRow, finishQuickWorkout, finishWorkout,
  logFirstSet, openWorkoutHistory, startWorkout,
} from "../fixtures/workout";

test("workout page shows plan and history tabs", async ({ page }) => {
  await page.goto("/workout");

  await expect(page.getByRole("tab", { name: /^Plan$/i })).toBeVisible();
  await expect(page.getByRole("tab", { name: /^History$/i })).toBeVisible();
  await expect(page.getByRole("button", { name: /start workout/i })).toBeVisible();

  await page.getByRole("tab", { name: /^History$/i }).click();
  await expect(
    page.getByText(/no completed workouts yet/i).first()
  ).toBeVisible();
});

test("dashboard shows recent workouts after completing a session", async ({
  page,
}) => {
  await finishQuickWorkout(page);
  await page.goto("/dashboard");

  await expect(page.getByText(/^Recent Workouts$/i)).toBeVisible();
  await expect(page.getByText(/480/).first()).toBeVisible();
  await page
    .getByRole("link", { name: /view all workouts/i })
    .click();
  await expect(page).toHaveURL(/\/workout\?tab=history/);
  await expect(page.getByText(/^Workout History$/i)).toBeVisible();
});

test("paused time is excluded from the completion screen and persisted workout history", async ({ page }) => {
  await page.clock.setFixedTime(new Date("2026-06-15T10:00:00Z"));
  await startWorkout(page);
  await logFirstSet(page);

  await page.clock.setFixedTime(new Date("2026-06-15T10:10:00Z"));
  await page.getByRole("button", { name: "Pause timer" }).click();
  const resume = page.getByRole("button", { name: "Resume timer" });
  await expect(resume).toBeVisible();
  await page.clock.setFixedTime(new Date("2026-06-15T10:20:00Z"));
  await resume.click();
  await expect(page.getByRole("button", { name: "Pause timer" })).toBeVisible();

  await page.clock.setFixedTime(new Date("2026-06-15T10:30:45Z"));
  await expect(page.getByText("20:45", { exact: true })).toBeVisible();
  await finishWorkout(page);
  await expect(page.getByText("20m", { exact: true })).toBeVisible();

  await page.getByRole("button", { name: "Done" }).click();
  await page.getByRole("link", { name: /view all workouts/i }).click();
  await expect(page).toHaveURL(/\/workout\?tab=history/);
  await page.reload();
  await expect(page.getByRole("button", { name: /\b20m\b/ })).toBeVisible();
});

test("user can edit set values from workout history", async ({ page }) => {
  await finishQuickWorkout(page);
  await openWorkoutHistory(page);

  await expandFirstHistoryRow(page);
  await expect(page.getByText(/60\s*kg\s*×\s*8/i).first()).toBeVisible();

  await page.getByRole("button", { name: /^Edit$/i }).click();

  const weightInput = page.getByRole("textbox", { name: /set 1 weight/i }).first();
  await weightInput.fill("65");
  await weightInput.blur();

  await page.getByRole("button", { name: /^Save$/i }).click();

  await expect(page.getByText(/65\s*kg\s*×\s*8/i).first()).toBeVisible({
    timeout: 5_000,
  });
});

test("user can delete a workout from history", async ({ page }) => {
  await finishQuickWorkout(page);
  await openWorkoutHistory(page);

  await expandFirstHistoryRow(page);

  await page.getByRole("button", { name: /^Delete$/i }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await dialog.getByRole("button", { name: /^Delete$/i }).click();

  await expect(page.getByText(/no completed workouts yet/i)).toBeVisible({
    timeout: 5_000,
  });
});

test("history export controls download the completed workout in both formats", async ({ page }) => {
  await finishQuickWorkout(page);
  await openWorkoutHistory(page);

  await page.getByRole("button", { name: "Export", exact: true }).click();
  for (const format of ["CSV", "JSON"]) {
    const downloadPromise = page.waitForEvent("download");
    await page.getByRole("button", { name: `Export ${format}`, exact: true }).click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toMatch(new RegExp(`\\.${format.toLowerCase()}$`));
    const content = await readFile((await download.path())!, "utf8");
    if (format === "CSV") {
      expect(content).toContain("weight_kg,reps");
      expect(content).toMatch(/,60,8,,yes,/);
    } else {
      const report = JSON.parse(content);
      expect(report.summary).toMatchObject({ workoutCount: 1, sets: 1, volumeKgReps: 480 });
      expect(report.workouts[0].exercises[0].sets).toEqual([
        expect.objectContaining({ weight: 60, reps: 8, completed: true }),
      ]);
    }
  }
});
