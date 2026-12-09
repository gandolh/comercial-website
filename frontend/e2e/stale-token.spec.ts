import type { Page } from "@playwright/test";
import { test, expect, IDS } from "./fixtures";

async function openWithStaleToken(page: Page, path: string) {
  await page.addInitScript(() => {
    localStorage.setItem("piataro.theme", "light");
    localStorage.setItem("cookie_consent", "accepted");
    if (!sessionStorage.getItem("stale-token-set")) {
      sessionStorage.setItem("stale-token-set", "1");
      localStorage.setItem("auth_token", "stale");
    }
  });
  const check = page.waitForResponse((response) => new URL(response.url()).pathname.endsWith("/users/me"));
  await page.goto(path);
  expect((await check).status()).toBe(401);
  await page.waitForLoadState("networkidle");
}

function where(page: Page): string {
  const url = new URL(page.url());
  return `${url.pathname}${url.search}`;
}

for (const path of ["/", `/anunturi/${IDS.listing}`, "/autentificare"]) {
  test(`a stale token on ${path} is cleared, and the page stays`, async ({ page }) => {
    await openWithStaleToken(page, path);
    expect(where(page)).toBe(path);
    expect(await page.evaluate(() => localStorage.getItem("auth_token"))).toBeNull();
  });
}

test("a stale token on a signed-in page lands on sign in with the way back", async ({ page }) => {
  await openWithStaleToken(page, "/cont");
  await expect.poll(() => where(page)).toBe("/autentificare?next=%2Fcont");
});

test("signing in follows next inside the app, and goes Home for anything else", async ({ page }) => {
  const password = process.env.PIATARO_E2E_PASSWORD;
  if (!password) throw new Error("set PIATARO_E2E_PASSWORD (the dev account's password on the scratch seed)");
  for (const [next, landing] of [
    ["%2Fcont", "/cont"],
    ["%2F%2Fexample.com%2Fcont", "/"],
    ["%2Fautentificare", "/"],
  ] as const) {
    await page.goto(`/autentificare?next=${next}`);
    await page.getByLabel("Email").fill("demo@example.com");
    await page.getByLabel("Parolă").fill(password);
    await page.getByRole("button", { name: "Autentifică-te" }).click();
    await expect.poll(() => where(page), { message: next }).toBe(landing);
    await page.evaluate(() => localStorage.removeItem("auth_token"));
  }
});
