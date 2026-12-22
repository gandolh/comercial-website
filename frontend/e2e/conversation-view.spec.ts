import type { Page } from "@playwright/test";
import { test, expect, openScreen, IDS } from "./fixtures";

const SHOTS = process.env.PIATARO_E2E_SHOTS;

/** Brings the seeded conversation up to `count` messages and returns the last one's text. */
async function fill(page: Page, count: number) {
  const api = process.env.PIATARO_E2E_API;
  const token = await page.evaluate(() => localStorage.getItem("auth_token"));
  const headers = { authorization: `Bearer ${token}` };
  const url = `${api}/conversations/${IDS.conversation}/messages`;
  const have = ((await (await page.request.get(url, { headers })).json()) as { body: string }[]).length;
  for (let i = have; i < count; i++) {
    const res = await page.request.post(url, { headers, data: { body: `Mesajul de probă ${i + 1}` } });
    expect(res.ok()).toBe(true);
  }
  const all = (await (await page.request.get(url, { headers })).json()) as { body: string }[];
  return all.at(-1)?.body ?? "";
}

for (const [width, height] of [
  [390, 844],
  [1280, 800],
] as const) {
  test(`a conversation opens on its messages at ${width}x${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    const screen = { name: "conversation", path: `/mesaje/${IDS.conversation}`, signedIn: true };
    await openScreen(page, screen);
    for (const count of [3, 60]) {
      const last = await fill(page, count);
      await page.reload();
      await page.waitForLoadState("networkidle");
      await expect(page.getByRole("log").getByText(last)).toBeInViewport({ ratio: 1 });
      await expect(page.getByRole("textbox", { name: "Mesajul tău" })).toBeInViewport({ ratio: 1 });
      await expect(page.getByRole("heading", { level: 2 }).first()).toBeInViewport({ ratio: 1 });
      expect(await page.evaluate(() => window.scrollY)).toBe(0);
      // Nothing lies over the writing field, the bottom bar included.
      const field = page.getByRole("textbox", { name: "Mesajul tău" });
      await field.click({ trial: true });
      if (SHOTS) await page.screenshot({ path: `${SHOTS}/conversation-${width}-${count}.png` });
    }
  });
}
