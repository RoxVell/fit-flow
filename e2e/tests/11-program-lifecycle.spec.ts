import { test, expect } from "../fixtures/base";
import { swipeLeft } from "../fixtures/gestures";
import { programCard } from "../fixtures/programs";

/**
 * The full "bring your own program" journey, which is the main reason a
 * user opens the Programs tab at all:
 *   create → activate → train from it → edit → delete.
 *
 * `04-programs.spec.ts` only checks that the create form renders and can
 * be cancelled; nothing exercised `createProgram` / `updateProgram` /
 * `deleteProgram` end to end.
 *
 * "Anderson Squat" and "Jefferson Curl" are the only exercises in
 * `public/exercises/manifest.json` matching those search terms, so the
 * picker resolves to exactly one row.
 */

const PROGRAM_NAME = "E2E Strength Block";

/**
 * Pick an exercise in the ExercisePickerDialog. The picker is the only
 * surface with the "Search exercises..." placeholder, so it doubles as a
 * scope even while the session-editor dialog is still mounted underneath.
 */
async function pickExercise(page: import("@playwright/test").Page, name: string) {
  const search = page.getByPlaceholder(/search exercises/i);
  await expect(search).toBeVisible();
  await search.fill(name);
  // A picker row's accessible name is "<exercise> <body part>", so this is
  // deliberately a substring match.
  await page.getByRole("button", { name }).click();
  await expect(search).toBeHidden();
}

test("user can create a program, activate it and train from it", async ({ page }) => {
  await page.goto("/programs/create");

  await page.getByPlaceholder(/push\/pull\/legs/i).fill(PROGRAM_NAME);

  // No sessions yet — the empty state offers the first one.
  await page.getByRole("button", { name: /create first session/i }).click();

  // Adding a session opens the session editor dialog straight away.
  const sessionDialog = page.getByRole("dialog");
  await expect(sessionDialog.getByText(/new session/i)).toBeVisible();

  const sessionName = page.getByPlaceholder(/session name/i);
  await sessionName.fill("Full Body A");

  await page.getByRole("button", { name: /^Add Exercise$/i }).click();
  await pickExercise(page, "Anderson Squat");
  await page.getByRole("button", { name: /^Add$/i }).click();
  await pickExercise(page, "Jefferson Curl");

  // Close the session editor and inspect the updated draft.
  await sessionDialog.getByRole("button", { name: "Done" }).click();
  await expect(page.getByRole("dialog")).toBeHidden();

  // The form now lists the session with its exercise count.
  await expect(page.getByText("Full Body A")).toBeVisible();
  await expect(page.getByRole("textbox", { name: "Name", exact: true })).toHaveValue(PROGRAM_NAME);
  await expect(page.getByText(/^2 exercises$/i)).toBeVisible();

  // Save returns to the library with the new program listed.
  await page.getByRole("button", { name: /^Save$/i }).click();
  await expect(page).toHaveURL(/\/programs\/library$/);
  await expect(page.getByText(PROGRAM_NAME)).toBeVisible();

  // A freshly created program is not active yet — activate it.
  const radio = page.getByRole("radio", { name: `Set active: ${PROGRAM_NAME}` });
  await radio.click();
  await expect(radio).toBeChecked();

  // The plan page picks it up and starting a workout loads its exercises.
  await page.goto("/workout");
  await expect(page.getByText(PROGRAM_NAME).first()).toBeVisible();
  await page.getByRole("button", { name: /start workout/i }).click();
  await expect(page).toHaveURL(/\/workout\/active/);
  // `exact` matters: the per-set "Complete set N, <exercise>" buttons also
  // contain the exercise name.
  await expect(
    page.getByRole("button", { name: "Anderson Squat", exact: true })
  ).toBeVisible({ timeout: 10_000 });
  await expect(
    page.getByRole("button", { name: "Jefferson Curl", exact: true })
  ).toBeVisible();
});

test("editing a program renames it in the library", async ({ page }) => {
  await page.goto("/programs/library");

  await programCard(page, "PPL").getByRole("link", { name: /^Edit$/i }).click();
  await expect(page).toHaveURL(/\/programs\/create\?edit=/);

  // Edit mode pre-populates the form from the stored program.
  const nameInput = page.getByPlaceholder(/push\/pull\/legs/i);
  await expect(nameInput).toHaveValue("PPL");
  await nameInput.fill("PPL Reloaded");

  await page.getByRole("button", { name: /^Update$/i }).click();
  await expect(page).toHaveURL(/\/programs\/library$/);
  await expect(page.getByText("PPL Reloaded")).toBeVisible();
  await expect(page.getByText(/^PPL$/)).toHaveCount(0);
});

test("failed program save preserves the draft and can be retried", async ({ page }) => {
  await page.goto("/programs/library");
  await programCard(page, "PPL").getByRole("link", { name: /^Edit$/i }).click();
  const nameInput = page.getByPlaceholder(/push\/pull\/legs/i);
  await expect(nameInput).toHaveValue("PPL");
  await nameInput.fill("PPL Retry");

  await page.evaluate(() => {
    const originalPut = IDBObjectStore.prototype.put;
    IDBObjectStore.prototype.put = function (this: IDBObjectStore, ...args: Parameters<IDBObjectStore["put"]>) {
      if (this.name === "programs") {
        IDBObjectStore.prototype.put = originalPut;
        throw new DOMException("Storage is full", "QuotaExceededError");
      }
      return originalPut.apply(this, args);
    };
  });

  await page.getByRole("button", { name: /^Update$/i }).click();
  await expect(page.getByRole("main").getByRole("alert")).toHaveText(/could not save the program/i);
  await expect(nameInput).toHaveValue("PPL Retry");
  await expect(page.getByText("Push A", { exact: true })).toBeVisible();

  await page.getByRole("button", { name: /^Update$/i }).click();
  await expect(page).toHaveURL(/\/programs\/library$/);
  await expect(page.getByText("PPL Retry")).toBeVisible();
});

test("user can delete a program from the library", async ({ page }) => {
  await page.goto("/programs/library");
  await expect(page.getByText(/^Upper \/ Lower$/).first()).toBeVisible();

  await programCard(page, "Upper / Lower")
    .getByRole("button", { name: /delete program/i })
    .click();

  const dialog = page.getByRole("dialog");
  await expect(dialog.getByText(/upper \/ lower/i)).toBeVisible();
  await dialog.getByRole("button", { name: /^Delete$/i }).click();

  await expect(page.getByText(/^Upper \/ Lower$/)).toHaveCount(0);
  // The seeded PPL program is untouched.
  await expect(page.getByText(/^PPL$/).first()).toBeVisible();
});

test("closing the session editor discards additions and edits until Done", async ({ page }) => {
  await page.goto("/programs/create");
  await page.getByRole("button", { name: /create first session/i }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByRole("button", { name: "Done" })).toBeDisabled();
  await dialog.getByPlaceholder(/session name/i).fill("Abandoned session");
  await dialog.getByRole("button", { name: "Close" }).click();
  await expect(page.getByText("No sessions yet")).toBeVisible();
  await expect(page.getByText("Unsaved changes")).toHaveCount(0);

  await page.goto("/programs/create?edit=prog1");
  const original = page.getByText("Push A", { exact: true });
  await original.click();
  await dialog.getByPlaceholder(/session name/i).fill("Not saved");
  await page.keyboard.press("Escape");
  await expect(original).toBeVisible();
  await expect(page.getByText("Unsaved changes")).toHaveCount(0);
  await original.click();
  await expect(dialog.getByPlaceholder(/session name/i)).toHaveValue("Push A");
  await dialog.getByPlaceholder(/session name/i).fill("Push session");
  await dialog.getByRole("button", { name: "Done" }).click();
  await expect(page.getByText("Push session", { exact: true })).toBeVisible();
  await expect(page.getByText("Unsaved changes")).toBeVisible();
});

test("swiping a session asks before deleting and persists only on update", async ({ page }) => {
  const url = "/programs/create?edit=prog1";
  await page.goto(url);
  const row = page.getByRole("button", { name: /^Push A / });
  await row.scrollIntoViewIfNeeded();
  const box = await row.boundingBox();
  if (!box) throw new Error("Missing session");
  const y = box.y + box.height / 2;
  await swipeLeft(page, box.x + 180, y, 100);
  const remove = page.getByRole("button", { name: "Delete Session: Push A" });
  await remove.click();
  const dialog = page.getByRole("dialog", { name: /delete.*Push A/i });
  await dialog.getByRole("button", { name: "Cancel" }).click();
  await expect(row).toBeVisible();
  await expect(page.getByText("Unsaved changes")).toHaveCount(0);
  await remove.click();
  await dialog.getByRole("button", { name: "Delete" }).click();
  await expect(row).toHaveCount(0);
  await expect(page.getByText("Unsaved changes")).toBeVisible();
  await page.getByRole("button", { name: "Update" }).click();
  await expect(page).toHaveURL(/\/programs\/library$/);
  await page.goto(url);
  await expect(page.getByText("Pull A", { exact: true })).toBeVisible();
  await expect(row).toHaveCount(0);
});
