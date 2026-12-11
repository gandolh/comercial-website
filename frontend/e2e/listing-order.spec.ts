import { mkdirSync } from "node:fs";
import path from "node:path";
import { test, expect, openScreen, type Theme } from "./fixtures";

// A paid listing the demo account has not bought: three pictures, a paywall and a file list.
const PAYWALL_LISTING = "20000000000000000000000000000005";

const shots = process.env.SHOTS_DIR;
const shotPrefix = process.env.SHOT_PREFIX ?? "shot";

async function openListing(page: import("@playwright/test").Page, theme: Theme = "light") {
  await openScreen(page, { name: "paywall", path: `/anunturi/${PAYWALL_LISTING}`, signedIn: true }, theme);
  await expect(page.locator("h1")).toBeVisible();
  await expect(page.locator("#paywall-title")).toBeVisible();
  await expect(page.locator("#files-title")).toBeVisible();
}

for (const width of [390, 1280]) {
  test(`the title comes before the description, paywall and files at ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await openListing(page);
    const before = await page.evaluate(() => {
      const h1 = document.querySelector("h1");
      const follows = (sel: string) => {
        const el = document.querySelector(sel);
        return !!h1 && !!el && !!(h1.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING);
      };
      return {
        description: follows("#description-title"),
        paywall: follows("#paywall-title"),
        files: follows("#files-title"),
      };
    });
    expect(before).toEqual({ description: true, paywall: true, files: true });
  });

  test(`Tab reaches the pricing card before the paywall's buy button at ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await openListing(page);
    await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
    let pricing = -1;
    let paywall = -1;
    for (let i = 0; i < 80 && paywall < 0; i++) {
      await page.keyboard.press("Tab");
      const where = await page.evaluate(() => {
        const el = document.activeElement;
        if (el?.closest('[aria-label="Preț"]')) return "pricing";
        if (el?.closest('[aria-labelledby="paywall-title"]')) return "paywall";
        return "other";
      });
      if (where === "pricing" && pricing < 0) pricing = i;
      if (where === "paywall") paywall = i;
    }
    expect(pricing, "Tab reaches the pricing card").toBeGreaterThanOrEqual(0);
    expect(paywall, "Tab reaches the paywall").toBeGreaterThanOrEqual(0);
    expect(pricing).toBeLessThan(paywall);
  });
}

for (const [theme, width, height] of [
  ["light", 1280, 800],
  ["dark", 390, 844],
] as const) {
  test(`shot of the listing page ${theme} ${width}`, async ({ page }) => {
    test.skip(!shots, "set SHOTS_DIR to take screenshots");
    if (!shots) return;
    mkdirSync(shots, { recursive: true });
    await page.setViewportSize({ width, height });
    await openListing(page, theme);
    await page.waitForTimeout(300);
    await page.screenshot({ path: path.join(shots, `${shotPrefix}-${theme}-${width}.png`), fullPage: true });
  });
}
