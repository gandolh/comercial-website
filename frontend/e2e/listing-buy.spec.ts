import { test, expect, openScreen, IDS } from "./fixtures";
import type { Page } from "@playwright/test";

const LISTING = `/anunturi/${IDS.listing}`;

async function signIn(page: Page) {
  await page.getByLabel("Email").fill("demo@example.com");
  await page.getByLabel("Parolă", { exact: true }).fill(process.env.PIATARO_E2E_PASSWORD ?? "");
  await page.getByRole("button", { name: "Conectează-te", exact: true }).click();
}

const backOnTheListing = (page: Page) => expect(page).toHaveURL((url) => url.pathname.endsWith(LISTING));

for (const name of ["price card", "author card"]) {
  test(`a visitor who writes to the author from the ${name} is back on the listing after signing in`, async ({
    page,
  }) => {
    await openScreen(page, { name: "listing", path: LISTING });
    const card = page.getByRole("region", { name: name === "price card" ? "Preț" : "Autor" });
    await card.getByRole("button", { name: /Contactează|Trimite mesaj/ }).click();
    await signIn(page);
    await backOnTheListing(page);
  });
}

/** The seeded listing, served as a free one whose price is stored as 0. */
async function asFree(page: Page) {
  await page.route(
    (url) => url.pathname === `/listings/${IDS.listing}`,
    async (route) => {
      const response = await route.fetch();
      const listing = (await response.json()) as object;
      await route.fulfill({ response, json: { ...listing, price_ron: 0, can_download: true } });
    },
  );
}

test("a price of 0 reads as free, and a visitor's download leads to sign-in and back", async ({ page }) => {
  await asFree(page);
  await openScreen(page, { name: "listing", path: LISTING });
  const price = page.getByRole("region", { name: "Preț" });
  await expect(price.getByText("Gratuit", { exact: true })).toBeVisible();
  await expect(price.getByText("RON")).toHaveCount(0);
  await page
    .getByRole("region", { name: "Fișiere" })
    .getByRole("button", { name: /Descarcă/ })
    .first()
    .click();
  await signIn(page);
  await backOnTheListing(page);
});

test("signing in goes nowhere off the site", async ({ page }) => {
  await openScreen(page, { name: "sign-in", path: "/autentificare?next=%2F%2Fexample.com%2Fcont" });
  await signIn(page);
  await expect(page).toHaveURL(`${process.env.PIATARO_E2E_URL}/`);
});
