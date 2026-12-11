import { test, expect, openScreen, IDS } from "./fixtures";
import type { APIRequestContext, Page } from "@playwright/test";

interface ApiCard {
  id: string;
  price_ron: number | null;
}

interface ApiAsset {
  original_filename: string;
  position: number;
}

async function saves(page: Page, request: APIRequestContext, listingId: string) {
  const api = process.env.PIATARO_E2E_API ?? "";
  const assets = (await (await request.get(`${api}/listings/${listingId}/assets`)).json()) as ApiAsset[];
  const first = [...assets].sort((a, b) => a.position - b.position)[0];
  expect(first, "the listing has a file").toBeDefined();

  await openScreen(page, { name: "detail", path: `/anunturi/${listingId}`, signedIn: true });
  const button = page.getByRole("button", { name: "Descarcă asset" });
  await expect(button).toBeVisible();
  const [file] = await Promise.all([page.waitForEvent("download"), button.click()]);
  expect(file.suggestedFilename()).toBe(first?.original_filename);
}

test("the listing page's download button saves the file to a buyer", async ({ page, request }) => {
  await saves(page, request, IDS.listing);
});

test("the listing page's download button saves the file of a free listing", async ({ page, request }) => {
  const api = process.env.PIATARO_E2E_API ?? "";
  const body = (await (await request.get(`${api}/listings?per_page=50`)).json()) as { listings: ApiCard[] };
  const free = body.listings.find((l) => l.price_ron === null && l.id !== IDS.ownListing);
  expect(free, "the dev seed has a free listing").toBeDefined();
  await saves(page, request, free?.id ?? "");
});

test("the listing page offers no download of a paid listing the viewer has not bought", async ({ page }) => {
  const unbought = "20000000000000000000000000000005";
  await openScreen(page, { name: "detail", path: `/anunturi/${unbought}`, signedIn: true });
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.getByRole("button", { name: "Descarcă asset" })).toHaveCount(0);
});
