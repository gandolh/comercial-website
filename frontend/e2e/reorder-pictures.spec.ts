import { mkdirSync } from "node:fs";
import path from "node:path";
import { test, expect, openScreen, IDS, type Theme } from "./fixtures";

const PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
  "base64",
);
const shots = process.env.SHOTS_DIR;

async function openEditor(page: import("@playwright/test").Page, theme: Theme = "light") {
  await openScreen(page, { name: "edit", path: `/anunturi/${IDS.ownListing}/editeaza`, signedIn: true }, theme);
  const cards = page.locator("article[data-image-id]");
  await expect(cards.first()).toBeVisible();
  const missing = 3 - (await cards.count());
  if (missing > 0) {
    const files = Array.from({ length: missing }, (_, i) => ({
      name: `extra-${i}.png`,
      mimeType: "image/png",
      buffer: PNG,
    }));
    await page.locator('input[type="file"][accept^="image/"]').setInputFiles(files);
  }
  await expect.poll(() => cards.count()).toBeGreaterThanOrEqual(3);
  return cards;
}

const order = (cards: import("@playwright/test").Locator) =>
  cards.evaluateAll((els) => els.map((el) => el.getAttribute("data-image-id")));

test("a keyboard user moves a picture later and earlier, hears the new place and keeps focus", async ({ page }) => {
  const cards = await openEditor(page);
  const before = await order(cards);

  await cards.first().getByRole("button", { name: "Șterge poza 1" }).focus();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("button", { name: "Mută mai târziu: poza 1" })).toBeFocused();
  await page.keyboard.press("Enter");

  const afterLater = await order(cards);
  expect(afterLater.slice(0, 2)).toEqual([before[1], before[0]]);
  await expect(page.getByRole("status").filter({ hasText: "locul 2 din" })).toHaveText(
    /Poza a fost mutată pe locul 2 din \d+\./,
  );
  await expect(page.getByRole("button", { name: "Mută mai târziu: poza 2" })).toBeFocused();

  await page.getByRole("button", { name: "Mută mai devreme: poza 2" }).press("Enter");
  expect(await order(cards)).toEqual(before);
  await expect(page.getByRole("status").filter({ hasText: "locul 1 din" })).toBeVisible();

  await page.reload();
  await expect(page.locator("article[data-image-id]").first()).toBeVisible();
  expect(await order(page.locator("article[data-image-id]"))).toEqual(before);
});

test("the first picture has no earlier button and the last no later button", async ({ page }) => {
  const cards = await openEditor(page);
  const last = (await cards.count()) - 1;
  await expect(cards.first().getByRole("button", { name: /Mută mai devreme/ })).toHaveCount(0);
  await expect(cards.last().getByRole("button", { name: /Mută mai târziu/ })).toHaveCount(0);
  await expect(cards.nth(last).getByRole("button", { name: /Mută mai devreme/ })).toHaveCount(1);
});

for (const [theme, width, height] of [
  ["light", 1280, 800],
  ["dark", 390, 844],
] as const) {
  test(`shot of the picture gallery ${theme} ${width}`, async ({ page }) => {
    test.skip(!shots, "set SHOTS_DIR to take screenshots");
    if (!shots) return;
    mkdirSync(shots, { recursive: true });
    await page.setViewportSize({ width, height });
    const cards = await openEditor(page, theme);
    await cards.first().scrollIntoViewIfNeeded();
    await page.waitForTimeout(300);
    await page
      .locator("section")
      .filter({ has: cards.first() })
      .first()
      .screenshot({ path: path.join(shots, `gallery-${theme}-${width}.png`) });
  });
}
