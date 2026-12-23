import { test, expect, openScreen, IDS } from "./fixtures";
import type { Page } from "@playwright/test";

const WIDTHS = [
  { width: 390, height: 844 },
  { width: 1280, height: 800 },
];

async function tokenFor(email: string): Promise<string> {
  const response = await fetch(`${process.env.PIATARO_E2E_API}/auth/login`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ email, password: process.env.PIATARO_E2E_PASSWORD }),
  });
  const body = (await response.json()) as { token?: string };
  if (!body.token) throw new Error(`the sign-in of ${email} failed (${response.status})`);
  return body.token;
}

const filesSection = (page: Page) =>
  page.locator("section").filter({ has: page.getByRole("heading", { name: "Fișiere", exact: true }) });

async function addFile(page: Page, name: string) {
  const files = filesSection(page);
  await files.locator('input[type="file"]').setInputFiles({
    name,
    mimeType: "application/zip",
    buffer: Buffer.from(`the bytes of ${name}`),
  });
  await expect(files.getByText(name, { exact: true })).toBeVisible();
}

for (const viewport of WIDTHS) {
  test(`the edit page adds and deletes a file, with no overflow at ${viewport.width}`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await openScreen(page, { name: "edit", path: `/anunturi/${IDS.ownListing}/editeaza`, signedIn: true });
    const files = filesSection(page);
    const deletes = files.getByRole("button", { name: /^Șterge / });
    const before = await deletes.count();
    expect(before, "the dev seed's listing has a file").toBeGreaterThan(0);
    await expect(files.getByRole("heading", { name: "Adaugă fișierele de descărcare" })).toHaveCount(0);

    const name = `adaugat-${viewport.width}-cu-un-nume-destul-de-lung-cat-sa-nu-incapa.zip`;
    await addFile(page, name);
    await expect(deletes).toHaveCount(before + 1);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);

    await files.getByRole("button", { name: `Șterge ${name}` }).click();
    await expect(deletes).toHaveCount(before);
    await expect(files.getByText(name, { exact: true })).toHaveCount(0);
  });
}

test("the last file of an active listing stays, with a Romanian line", async ({ page }) => {
  await openScreen(page, { name: "edit", path: `/anunturi/${IDS.ownListing}/editeaza`, signedIn: true });
  const files = filesSection(page);
  const deletes = files.getByRole("button", { name: /^Șterge / });
  while ((await deletes.count()) > 1) {
    const left = (await deletes.count()) - 1;
    await deletes.first().click();
    await expect(deletes).toHaveCount(left);
  }
  await deletes.click();
  await expect(files.getByRole("alert")).toHaveText(
    "Un anunț publicat sau cumpărat are nevoie de cel puțin un fișier.",
  );
  await expect(deletes).toHaveCount(1);
});

// Needs a freshly seeded database: the seller's change stays in it.
test("a buyer's paid order says the files changed only after the seller changes them", async ({ page, browser }) => {
  await openScreen(page, { name: "orders", path: "/comenzi", signedIn: true });
  const order = page
    .getByRole("listitem")
    .filter({ has: page.locator(`a[href$="/anunturi/${IDS.listing}"]`) })
    .first();
  await expect(order).toBeVisible();
  await expect(order.getByText(/Fișiere actualizate/)).toHaveCount(0);

  const token = await tokenFor("seller@example.com");
  const seller = await browser.newContext();
  await seller.addInitScript((value) => {
    localStorage.setItem("cookie_consent", "accepted");
    localStorage.setItem("auth_token", value);
  }, token);
  const edit = await seller.newPage();
  await edit.goto(new URL(`/anunturi/${IDS.listing}/editeaza`, page.url()).href);
  await addFile(edit, "versiunea-noua.zip");
  await seller.close();

  for (const viewport of WIDTHS) {
    await page.setViewportSize(viewport);
    await page.reload();
    await expect(order.getByText(/^Fișiere actualizate pe \d{1,2} [a-z]+ \d{4}$/)).toBeVisible();
  }
});
