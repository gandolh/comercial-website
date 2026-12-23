import type { Page } from "@playwright/test";
import { test, expect, openScreen } from "./fixtures";

const API = process.env.PIATARO_E2E_API ?? "";

test.use({ viewport: { width: 390, height: 844 } });

async function signIn(email: string) {
  const response = await fetch(`${API}/auth/login`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ email, password: process.env.PIATARO_E2E_PASSWORD }),
  });
  const { token } = (await response.json()) as { token: string };
  return { authorization: `Bearer ${token}` };
}

/** A priced, active listing, no bundle, of the other account that the buyer hasn't bought yet. */
async function somethingToBuy(seller: Record<string, string>, buyer: Record<string, string>) {
  const read = async <T>(path: string, headers: Record<string, string>) =>
    (await (await fetch(`${API}${path}`, { headers })).json()) as T;
  const bought = await read<{ listing_id: string }[]>("/orders", buyer);
  const { listings } = await read<{ listings: { id: string; title: string; price_ron: number | null }[] }>(
    "/me/listings?active=true",
    seller,
  );
  for (const listing of listings) {
    if (!listing.price_ron || bought.some((order) => order.listing_id === listing.id)) continue;
    const files = await read<unknown[]>(`/listings/${listing.id}/assets`, seller);
    const inside = await read<unknown[]>(`/listings/${listing.id}/bundle-items`, seller);
    if (files.length > 0 && inside.length === 0) return listing;
  }
  throw new Error("the dev seed has nothing left for the demo account to buy");
}

async function downloads(page: Page, at = page.locator("main")) {
  const button = at.getByRole("button", { name: /^Descarcă „.+”$/ }).first();
  const label = (await button.getAttribute("aria-label")) ?? "";
  const [file] = await Promise.all([page.waitForEvent("download"), button.click()]);
  expect(file.suggestedFilename()).toBe(label.slice("Descarcă „".length, -1));
}

test("a buyer downloads what they bought after the seller pauses the listing", async ({ page }) => {
  test.slow(); // a purchase and three page loads
  const seller = await signIn("elena.marinescu@example.com");
  const listing = await somethingToBuy(seller, await signIn("demo@example.com"));

  await openScreen(page, { name: "detail", path: `/anunturi/${listing.id}`, signedIn: true });
  await page.getByRole("button", { name: /^Cumpără pentru/ }).click();
  await expect(page.getByRole("heading", { name: "Plată confirmată" })).toBeVisible();
  const paidPage = page.url();

  const paused = await fetch(`${API}/listings/${listing.id}/deactivate`, { method: "POST", headers: seller });
  expect(paused.status).toBe(200);

  // The files are not there for a moment: the order says so, and the button loads them.
  let broken = true;
  await page.route(/\/assets$/, (route) => (broken ? route.fulfill({ status: 503, body: "{}" }) : route.fallback()));
  await page.goto("/comenzi");
  const order = page.getByRole("listitem").filter({ has: page.getByRole("heading", { name: listing.title }) });
  // The query tries once more, a second later, before it gives up.
  await expect(order.getByText("Nu am putut încărca fișierele.")).toBeVisible({ timeout: 15_000 });
  await expect(order.getByRole("link")).toHaveCount(0);
  broken = false;
  await order.getByRole("button", { name: "Încearcă din nou" }).click();
  await downloads(page, order);

  await page.goto(paidPage);
  await expect(page.getByRole("heading", { name: "Plată confirmată" })).toBeVisible();
  await expect(page.getByRole("link", { name: /^Descarcă/ })).toHaveCount(0);
  await downloads(page);
});
