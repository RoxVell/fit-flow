import { expect, type Page } from "@playwright/test";

/**
 * Start the recommended session from the plan page and wait for the first
 * set row to render. Returns once the active screen is interactive.
 */
export async function startWorkout(page: Page) {
  await page.goto("/workout");
  await page.getByRole("button", { name: /start workout/i }).click();
  await expect(page).toHaveURL(/\/workout\/active/);
  await expect(
    page.getByRole("textbox", { name: /set 1 weight/i }).first()
  ).toBeVisible({ timeout: 10_000 });
}

/**
 * Fill weight + reps on the first set of the first exercise and tick it
 * complete. `blur()` matters: SetRow only commits the weight on blur.
 */
export async function logFirstSet(page: Page, weight = "60", reps = "8") {
  const firstWeight = page.getByRole("textbox", { name: /set 1 weight/i }).first();
  await expect(firstWeight).toBeVisible({ timeout: 10_000 });
  await firstWeight.fill(weight);
  await firstWeight.blur();

  const firstReps = page.getByRole("spinbutton", { name: /set 1 reps/i }).first();
  await firstReps.fill(reps);
  await firstReps.blur();

  const completeSet = page.getByRole("button", { name: /complete set 1/i }).first();
  await expect(completeSet).toBeEnabled();
  await completeSet.click();
  await expect(completeSet).toHaveAttribute("aria-pressed", "true");
}

/** Seed one-set workouts for the draft's first exercise, defaulting to 50 kg × 8. */
export async function seedPreviousSet(page: Page, history = [{ daysAgo: 7, weight: 50, reps: 8 }]) {
  await page.evaluate((entries) => new Promise<void>((resolve, reject) => {
    const request = indexedDB.open("fitflow_v2");
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      const database = request.result;
      const tx = database.transaction(["workoutDrafts", "workoutLogs"], "readwrite");
      const draft = tx.objectStore("workoutDrafts").get("active");
      draft.onsuccess = () => entries.forEach(({ daysAgo, weight, reps }, i) => {
        const id = `previous-workout-${i}`;
        const startedAt = new Date(Date.now() - daysAgo * 86_400_000);
        const endedAt = new Date(startedAt.getTime() + 3_600_000).toISOString();
        tx.objectStore("workoutLogs").put({
          id, startedAt: startedAt.toISOString(), endedAt, revision: 1, updatedAt: endedAt,
          exercises: [{
            id: `${id}-entry`, exerciseId: draft.result.exercises[0].exerciseId,
            workoutLogId: id, sortOrder: 0,
            sets: [{ id: `${id}-set`, loggedExerciseId: `${id}-entry`, type: "working",
              setOrder: 0, weight, reps, completed: true }],
          }],
        });
      });
      tx.oncomplete = () => { database.close(); resolve(); };
      tx.onerror = () => { database.close(); reject(tx.error); };
    };
  }), history);
}

/** Log one set and finish the active workout, landing on the triumph screen. */
export async function finishQuickWorkout(page: Page) {
  await startWorkout(page);
  await logFirstSet(page);
  await finishWorkout(page);
}

export async function finishWorkout(page: Page) {
  await page.getByRole("button", { name: /^Finish$/i }).first().click();
  const confirm = page.getByRole("button", { name: /finish anyway/i });
  await expect(confirm).toBeVisible({ timeout: 5_000 });
  await confirm.click();

  await expect(
    page.getByText(/workout (complete|saved)/i).first()
  ).toBeVisible({ timeout: 10_000 });
}

/** Close triumph and open the workout history tab. */
export async function openWorkoutHistory(page: Page) {
  await page.getByRole("button", { name: /^Done$/i }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
  await page.getByRole("navigation").getByRole("link", { name: "Workout", exact: true }).click();
  await page.getByRole("tab", { name: /^History$/i }).click();
  await expect(
    page
      .getByText(/workout history|no completed workouts yet/i)
      .first()
  ).toBeVisible();
}

/** Expand the first workout row in the history list. */
export async function expandFirstHistoryRow(page: Page) {
  const firstRow = page.getByRole("main").getByRole("button", { expanded: false })
    .filter({ hasNotText: /export|collapse/i }).first();
  await expect(firstRow).toBeVisible({ timeout: 5_000 });
  await firstRow.click();
}
