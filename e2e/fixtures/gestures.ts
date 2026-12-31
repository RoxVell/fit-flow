import type { Page } from "@playwright/test";

/** Motion samples pointer movement on animation frames. WebKit can deliver
 * all of Playwright's mouse.move steps before the next frame otherwise. */
export async function swipeLeft(page: Page, x: number, y: number, distance = 90) {
  await page.mouse.move(x, y);
  await page.mouse.down();
  for (let step = 1; step <= 8; step++) {
    await page.mouse.move(x - distance * step / 8, y);
    await page.evaluate(() => new Promise(requestAnimationFrame));
  }
  await page.mouse.up();
}
