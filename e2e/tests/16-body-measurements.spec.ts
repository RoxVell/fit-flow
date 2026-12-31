import { test, expect } from "../fixtures/base";
import { swipeLeft } from "../fixtures/gestures";

test.beforeEach(async ({ page }) => {
  await page.goto("/progress?tab=body");
  await expect(page.getByRole("tab", { name: /^Body$/i })).toHaveAttribute(
    "aria-selected",
    "true"
  );
});

test("body tab starts empty and links to the log form", async ({ page }) => {
  await expect(page.getByText(/log your first measurement/i).first()).toBeVisible();

  await page.getByRole("button", { name: /log measurement/i }).click();
  await expect(page).toHaveURL(/\/progress\/body\/log$/);
  await expect(page.getByRole("heading", { name: /log measurement/i })).toBeVisible();
});

test("save is disabled until at least one metric is entered", async ({ page }) => {
  await page.getByRole("button", { name: /log measurement/i }).click();

  const save = page.getByRole("button", { name: /^Save$/i });
  await expect(save).toBeDisabled();

  await page.getByRole("spinbutton", { name: /^Weight \(kg\)$/i }).fill("81.4");
  await expect(save).toBeEnabled();
});

test("a logged snapshot lands in the history list and the charts", async ({ page }) => {
  await page.getByRole("button", { name: /log measurement/i }).click();

  await page.getByRole("spinbutton", { name: /^Weight \(kg\)$/i }).fill("81.4");
  await page.getByRole("spinbutton", { name: /^Chest \(cm\)$/i }).fill("104");
  // Bilateral metrics get a side suffix in their accessible name.
  await page.getByRole("spinbutton", { name: /left arm \(cm\) \(left\)/i }).fill("38.5");

  await page.getByRole("button", { name: /^Save$/i }).click();

  // Saving routes back to the Body tab.
  await expect(page).toHaveURL(/\/progress\?tab=body$/, { timeout: 10_000 });

  // The history section only renders once a snapshot exists.
  await expect(page.getByRole("heading", { name: /^Measurement history$/i })).toBeVisible({
    timeout: 10_000,
  });
  const row = page.getByRole("button", { name: /81\.4 kg/ });
  await expect(row).toHaveAttribute("aria-expanded", "false");
  await row.click();
  await expect(page.getByText("104 cm", { exact: true })).toBeVisible();
  await expect(page.getByText("Left 38.5 cm", { exact: true })).toBeVisible();
  await expect(page.getByText("Body weight, kg")).toBeVisible();
  await expect(page.getByText("Circumferences, cm")).toBeVisible();

  // The charts flip out of their empty state.
  await expect(page.getByText(/log your first measurement/i)).toHaveCount(0);
});

test("back leaves the log form without saving", async ({ page }) => {
  await page.getByRole("button", { name: /log measurement/i }).click();
  await page.getByRole("spinbutton", { name: /^Weight \(kg\)$/i }).fill("81.4");

  await page.getByRole("button", { name: /^Back$/i }).click();

  await expect(page).toHaveURL(/\/progress/);
  await expect(page.getByText(/log your first measurement/i).first()).toBeVisible();
});

for (const pointer of ["mouse", "touch"] as const) {
  test(`swiping a measurement keeps delete available after release (${pointer})`, async ({ page, context }) => {
    await page.getByRole("button", { name: /log measurement/i }).click();
    await page.getByRole("spinbutton", { name: /^Weight \(kg\)$/i }).fill("81.4");
    await page.getByRole("button", { name: /^Save$/i }).click();
    const summary = page.getByText("81.4 kg", { exact: true });
    await expect(summary).toBeVisible();
    const row = summary.locator("xpath=ancestor::div[contains(@class,'touch-pan-y')][1]");
    await row.scrollIntoViewIfNeeded();
    const box = await row.boundingBox();
    if (!box) throw new Error("Measurement row is missing");
    const x = box.x + box.width / 2;
    const y = box.y + box.height / 2;
    if (pointer === "touch") {
      const cdp = await context.newCDPSession(page);
      await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y, id: 1 }] });
      for (let step = 1; step <= 12; step++) {
        await cdp.send("Input.dispatchTouchEvent", {
          type: "touchMove", touchPoints: [{ x: x - step * 80 / 12, y, id: 1 }],
        });
        await page.evaluate(() => new Promise(requestAnimationFrame));
      }
      await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
      await cdp.detach();
    } else {
      await swipeLeft(page, x, y, 80);
    }

    // An immediate click can race an erroneous tap-to-close animation. Require
    // the revealed state to persist across rendering frames before deleting.
    await expect.poll(() => row.evaluate(async (element) => {
      for (let frame = 0; frame < 12; frame++) {
        await new Promise(requestAnimationFrame);
        if (Math.abs(new DOMMatrixReadOnly(getComputedStyle(element).transform).m41 + 72) > 0.5) return false;
      }
      return true;
    })).toBe(true);
    await page.getByRole("button", { name: "Delete", exact: true }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole("heading")).toContainText("Delete the measurement for");
    await expect(dialog.getByText("81.4 kg")).toBeVisible();
    await dialog.getByRole("button", { name: /^Delete$/i }).click();
    await expect(summary).toHaveCount(0);
    await expect(page.getByText(/log your first measurement/i).first()).toBeVisible();
  });
}
