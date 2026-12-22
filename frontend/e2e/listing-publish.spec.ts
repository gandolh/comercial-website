import { test, expect } from "./fixtures";
import type { Browser, Page } from "@playwright/test";

// Both tests publish a listing, so they need a freshly seeded database: the weekly limit counts them.
async function signedInPage(browser: Browser, email: string): Promise<Page> {
  const response = await fetch(`${process.env.PIATARO_E2E_API}/auth/login`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ email, password: process.env.PIATARO_E2E_PASSWORD }),
  });
  const body = (await response.json()) as { token?: string };
  if (!body.token) throw new Error(`the sign-in of ${email} failed (${response.status})`);
  const context = await browser.newContext();
  await context.addInitScript((token) => {
    localStorage.setItem("auth_token", token);
    localStorage.setItem("cookie_consent", "accepted");
  }, body.token);
  return context.newPage();
}

async function toPriceStep(page: Page, title: string, fileName: string) {
  await page.goto("/adauga-anunt");
  await page.getByRole("button", { name: "Fonturi" }).click();
  await page.getByLabel("Titlu anunț*").fill(title);
  await page.getByLabel("Descriere*").fill("O descriere destul de lungă pentru un anunț.");
  await page.getByRole("button", { name: "Continuă" }).click();
  await page
    .locator('input[type="file"]')
    .setInputFiles({ name: fileName, mimeType: "application/octet-stream", buffer: Buffer.from("the file's bytes") });
  await expect(page.getByText(fileName, { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Continuă" }).click();
  await expect(page.getByRole("heading", { name: /imagini|fotografii/i })).toBeVisible();
  await page.getByRole("button", { name: "Continuă" }).click();
  await expect(page.getByRole("heading", { name: "Stabilește prețul" })).toBeVisible();
}

async function publish(page: Page) {
  await page.getByRole("checkbox").click();
  await page.getByRole("button", { name: "Publică anunțul" }).click();
  await page.waitForURL(/\/anunturi\/[^/]+$/);
}

test("a price that fails to save keeps the wizard on the price step", async ({ browser }) => {
  const page = await signedInPage(browser, "seller@example.com");
  await toPriceStep(page, "Anunț cu preț care nu se salvează", "font.zip");

  let failed = false;
  await page.route(
    (url) => /\/listings\/[^/]+$/.test(url.pathname),
    async (route) => {
      if (route.request().method() !== "PATCH" || failed) return route.fallback();
      failed = true;
      await route.fulfill({ status: 500, contentType: "application/json", body: '{"error":"boom"}' });
    },
  );
  await page.getByLabel("Preț (RON)").fill("50");
  await page.getByRole("button", { name: "Continuă" }).click();

  await expect(page.getByText("Nu am putut salva modificările.").first()).toBeVisible();
  await expect(page.getByRole("heading", { name: "Stabilește prețul" })).toBeVisible();
  await expect(page.getByLabel("Preț (RON)")).toHaveValue("50");
  await expect(page.getByRole("button", { name: "Publică anunțul" })).toHaveCount(0);

  await page.getByRole("button", { name: "Continuă" }).click();
  await expect(page.getByRole("button", { name: "Publică anunțul" })).toBeVisible();
  await expect(page.getByText("50 RON").first()).toBeVisible();
});

test("a file with no extension can be bought and downloaded", async ({ browser }) => {
  const seller = await signedInPage(browser, "seller@example.com");
  await toPriceStep(seller, "Licență fără extensie", "LICENSE");
  await seller.getByLabel("Preț (RON)").fill("12");
  await seller.getByRole("button", { name: "Continuă" }).click();
  await publish(seller);

  const buyer = await signedInPage(browser, "demo@example.com");
  await buyer.goto(new URL(seller.url()).pathname);
  await expect(buyer.getByText("LICENSE", { exact: true })).toBeVisible();
  await expect(buyer.getByText("Format", { exact: true })).toHaveCount(0);
  await buyer
    .locator("section")
    .filter({ has: buyer.locator("#paywall-title") })
    .getByRole("button")
    .click();
  await buyer.waitForURL(/comenzi\/confirmare/);
  await expect(buyer.getByText(/confirmat|reușit|mulțumim/i).first()).toBeVisible();

  await buyer.goto(new URL(seller.url()).pathname);
  const button = buyer.getByRole("button", { name: "Descarcă asset" });
  await expect(button).toBeVisible();
  const [file] = await Promise.all([buyer.waitForEvent("download"), button.click()]);
  expect(file.suggestedFilename()).toBe("LICENSE");
});
