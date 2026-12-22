import type { Page } from "@playwright/test";
import { test, expect, openScreen, IDS } from "./fixtures";

async function accountApi(): Promise<{ api: string; password: string }> {
  const api = process.env.PIATARO_E2E_API;
  const password = process.env.PIATARO_E2E_PASSWORD;
  if (!api || !password) throw new Error("set PIATARO_E2E_API and PIATARO_E2E_PASSWORD");
  return { api, password };
}

async function profile(page: Page, api: string) {
  const token = await page.evaluate(() => localStorage.getItem("auth_token"));
  const response = await page.request.get(`${api}/users/me`, { headers: { authorization: `Bearer ${token}` } });
  return (await response.json()) as Record<string, string | null>;
}

const KEPT = {
  bio: "Desenez fonturi și icoane.",
  website: "https://example.com/portofoliu",
  social_twitter: "demo_tw",
  social_instagram: "demo_ig",
  social_github: "demo_gh",
};

test("after a password sign-in, saving the name alone keeps the rest of the profile", async ({ page }) => {
  const { api, password } = await accountApi();
  const login = await page.request.post(`${api}/auth/login`, { data: { email: "demo@example.com", password } });
  const { token } = (await login.json()) as { token: string };
  await page.request.patch(`${api}/users/me`, { headers: { authorization: `Bearer ${token}` }, data: KEPT });

  await page.goto("/autentificare?next=%2Fcont%2Fsetari");
  await page.getByLabel("Email").fill("demo@example.com");
  await page.getByLabel("Parolă").fill(password);
  await page.getByRole("button", { name: "Conectează-te" }).click();
  await expect(page.getByLabel("Nume afișat")).not.toHaveValue("");
  await expect(page.locator("#bio")).toHaveValue(KEPT.bio);

  const name = `Demo ${Date.now() % 100000}`;
  await page.getByLabel("Nume afișat").fill(name);
  const saved = page.waitForResponse((r) => r.request().method() === "PATCH" && r.url().endsWith("/users/me"));
  await page.getByRole("button", { name: "Salvează profilul" }).click();
  await saved;

  expect(await profile(page, api)).toMatchObject({ display_name: name, ...KEPT });

  // Away and back inside the app, which keeps the store: the fields show what was saved.
  await page.getByRole("link", { name: "Mercatus, acasă" }).first().click();
  await page.goBack();
  await expect(page.getByLabel("Nume afișat")).toHaveValue(name);
});

test("a 503 at start keeps the token, and Încearcă din nou signs the person back in", async ({ page }) => {
  let down = true;
  await page.route("**/users/me", (route) => (down ? route.fulfill({ status: 503, body: "{}" }) : route.fallback()));
  await openScreen(page, { name: "settings", path: "/cont/setari", signedIn: true });
  const retry = page.getByRole("button", { name: "Încearcă din nou" });
  await expect(retry).toBeVisible({ timeout: 15_000 });
  expect(await page.evaluate(() => localStorage.getItem("auth_token"))).not.toBeNull();

  down = false;
  await retry.click();
  await expect(page.getByLabel("Nume afișat")).not.toHaveValue("");
});

test("a review being typed is still there six minutes later, when the page refetches", async ({ page }) => {
  await page.clock.install();
  await openScreen(page, { name: "detail", path: `/anunturi/${IDS.listing}`, signedIn: true });
  const reviews = page.getByRole("region", { name: /recenzii/i });
  const edit = reviews.getByRole("button", { name: "Editează", exact: true });
  if ((await edit.count()) > 0) await edit.click();
  const field = reviews.locator("textarea");
  await field.fill("Scriu o recenzie și mă întorc.");

  await page.clock.fastForward("06:00");
  const refetch = page.waitForResponse((r) => r.url().endsWith(`/listings/${IDS.listing}`));
  await page.evaluate(() => window.dispatchEvent(new Event("visibilitychange")));
  await refetch;
  await page.waitForLoadState("networkidle");
  await expect(field).toHaveValue("Scriu o recenzie și mă întorc.");
});
