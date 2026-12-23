import type { Browser, Page } from "@playwright/test";
import { test, expect, openScreen, IDS } from "./fixtures";

test.use({ viewport: { width: 390, height: 844 } });

// A read that is still being answered when a test ends must not fail the next one.
test.afterEach(({ page }) => page.unrouteAll({ behavior: "ignoreErrors" }));

interface Card {
  id: string;
  title: string;
  price_ron: number | null;
  category: string;
  cover_url: null;
  seller_verified: boolean;
  posted_at: string;
  active: boolean;
  expires_at: string;
}

const inDays = (days: number) => new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();

const card = (n: number, extra: Partial<Card> = {}): Card => ({
  id: `made-${n}`,
  title: `Anunțul ${n}`,
  price_ron: 10,
  category: "sabloane",
  cover_url: null,
  seller_verified: false,
  posted_at: inDays(-1),
  active: true,
  expires_at: inDays(20),
  ...extra,
});

const cards = (count: number) => Array.from({ length: count }, (_, i) => card(i + 1));

/** Stands in for `GET /me/listings`, paged as the API pages it, and for deleting one of its listings. */
async function owning(page: Page, listings: Card[], expiring: Card[] = []) {
  await page.route(
    (url) => url.pathname === "/me/listings",
    async (route) => {
      const query = new URL(route.request().url()).searchParams;
      const found = query.has("expiring_days") ? expiring : query.get("active") === "true" ? listings : [];
      const perPage = Number(query.get("per_page") ?? 12);
      const at = Number(query.get("page") ?? 1);
      await route.fulfill({
        json: {
          listings: found.slice((at - 1) * perPage, at * perPage),
          total_count: found.length,
          total_pages: Math.ceil(found.length / perPage),
          page: at,
        },
      });
    },
  );
  await page.route(
    (url) => url.pathname.startsWith("/listings/made-"),
    async (route) => {
      if (route.request().method() !== "DELETE") return route.fallback();
      const id = new URL(route.request().url()).pathname.split("/")[2];
      const gone = listings.findIndex((l) => l.id === id);
      if (gone >= 0) listings.splice(gone, 1);
      await route.fulfill({ status: 204 });
    },
  );
}

const openMine = (page: Page) => openScreen(page, { name: "my-listings", path: "/cont/anunturi", signedIn: true });

const editLinks = (page: Page) => page.locator("main").getByRole("link", { name: /^Editează / });

const hrefs = (page: Page) => editLinks(page).evaluateAll((links) => links.map((l) => l.getAttribute("href")));

test("each of 24 listings can be opened for editing, 12 to a page", async ({ page }) => {
  await owning(page, cards(24));
  await openMine(page);
  await expect(editLinks(page)).toHaveCount(12);
  const first = await hrefs(page);
  await page.getByRole("button", { name: "Pagina 2" }).click();
  await expect(page.getByRole("link", { name: "Editează Anunțul 24" })).toBeVisible();
  const all = [...first, ...(await hrefs(page))];
  expect(all).toEqual(Array.from({ length: 24 }, (_, i) => `/anunturi/made-${i + 1}/editeaza`));
});

test("with 12 listings there are no page buttons, and with none the list says so", async ({ page }) => {
  await owning(page, cards(12));
  await openMine(page);
  await expect(editLinks(page)).toHaveCount(12);
  await expect(page.getByRole("navigation", { name: "Paginare" })).toHaveCount(0);
  await page.getByRole("tab", { name: /Inactive/ }).click();
  await expect(page.getByRole("heading", { name: "Niciun anunț în această categorie" })).toBeVisible();
  await expect(page.getByRole("navigation", { name: "Paginare" })).toHaveCount(0);
});

test("deleting the only listing of the last page goes to the page before", async ({ page }) => {
  await owning(page, cards(13));
  await openMine(page);
  await page.getByRole("button", { name: "Pagina 2" }).click();
  await expect(editLinks(page)).toHaveCount(1);
  await page.getByRole("button", { name: "Șterge Anunțul 13" }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Șterge" }).click();
  await expect(editLinks(page)).toHaveCount(12);
  await expect(page.getByRole("navigation", { name: "Paginare" })).toHaveCount(0);
});

test("the dashboard lists every listing its red line counts, with the renew button", async ({ page }) => {
  const expiring = [card(101, { expires_at: inDays(1.5) }), card(102, { expires_at: inDays(2.5) })];
  await owning(page, cards(24), expiring);
  await page.route(
    (url) => url.pathname === "/users/me/stats",
    async (route) => {
      const response = await route.fetch();
      const stats = (await response.json()) as { listings: Record<string, unknown> };
      await route.fulfill({ response, json: { ...stats, listings: { ...stats.listings, expiring_soon: 2 } } });
    },
  );
  await openScreen(page, { name: "dashboard", path: "/cont", signedIn: true });
  await expect(page.getByRole("alert")).toContainText("Ai 2 anunțuri care expiră în curând.");
  const section = page.getByRole("region", { name: "Anunțuri care expiră curând" });
  for (const listing of expiring) await expect(section.getByRole("heading", { name: listing.title })).toBeVisible();
  await expect(section.getByRole("button", { name: /Reînnoiește/ })).toHaveCount(2);
});

/** The owner's listing as a bundle that holds `held`, with `others` as its live listings to pick from. */
async function openBundle(page: Page, held: Card[], others: Card[]) {
  const saved: string[][] = [];
  await owning(page, others);
  await page.route(
    (url) => url.pathname === `/listings/${IDS.ownListing}`,
    async (route) => {
      if (route.request().method() !== "GET" || route.request().resourceType() === "document") return route.fallback();
      const response = await route.fetch();
      const listing = (await response.json()) as Record<string, unknown>;
      await route.fulfill({ response, json: { ...listing, is_bundle: true } });
    },
  );
  await page.route(/\/bundle-items$/, async (route) => {
    if (route.request().method() === "GET") return route.fulfill({ json: held });
    const { child_listing_ids: ids } = route.request().postDataJSON() as { child_listing_ids: string[] };
    saved.push(ids);
    await route.fulfill({ json: { bundle_listing_id: IDS.ownListing, child_listing_ids: ids } });
  });
  await openScreen(page, { name: "edit", path: `/anunturi/${IDS.ownListing}/editeaza`, signedIn: true });
  const section = page.locator("section", { has: page.getByRole("button", { name: "Salvează pachetul" }) });
  return { section, saved, rows: section.getByRole("listitem") };
}

test("a bundle's chosen listings come first, whatever their state, and can be taken out", async ({ page }) => {
  const held = [
    card(201, { title: "Unul pus pe pauză", active: false }),
    card(202, { title: "Unul expirat", expires_at: inDays(-1) }),
  ];
  const { section, saved, rows } = await openBundle(page, held, cards(3));
  await expect(rows).toHaveCount(5);
  await expect(rows.nth(0)).toContainText("Unul pus pe pauză");
  await expect(rows.nth(0)).toContainText("Pus pe pauză");
  await expect(rows.nth(1)).toContainText("Expirat");
  await expect(rows.nth(2)).toContainText("Șabloane & Template-uri");
  await section.getByRole("checkbox", { name: "Unul pus pe pauză" }).click();
  await section.getByRole("button", { name: "Salvează pachetul" }).click();
  await expect.poll(() => saved).toEqual([["made-202"]]);
});

test("what is ticked stays ticked from one page of the picker to the next", async ({ page }) => {
  const { section, saved } = await openBundle(page, [card(60)], cards(60));
  await section.getByRole("checkbox", { name: "Anunțul 3", exact: true }).click();
  await section.getByRole("button", { name: "Pagina 2" }).click();
  await expect(section.getByRole("checkbox", { name: "Anunțul 51", exact: true })).toBeVisible();
  await expect(section.getByRole("checkbox", { name: "Anunțul 60", exact: true })).toBeChecked();
  await expect(section.getByRole("checkbox", { name: "Anunțul 3", exact: true })).toBeChecked();
  await expect(section.getByText("2 active selectate")).toBeVisible();
  // 10 RON each: the one saved and the one ticked on the page before.
  await expect(section.getByText("20 RON", { exact: true })).toBeVisible();
  await section.getByRole("button", { name: "Salvează pachetul" }).click();
  await expect.poll(() => saved.map((ids) => [...ids].sort())).toEqual([["made-3", "made-60"]]);
});

test("a picker page that waits for the network doesn't say there are no other listings", async ({ page, context }) => {
  const { section } = await openBundle(page, [], cards(60));
  await context.setOffline(true);
  await section.getByRole("button", { name: "Pagina 2" }).click();
  await expect(section.getByRole("checkbox")).toHaveCount(0);
  await expect(section.getByText("Nu ai alte anunțuri active")).toHaveCount(0);
  await context.setOffline(false);
  await expect(section.getByRole("checkbox", { name: "Anunțul 51", exact: true })).toBeVisible();
});

async function sellerPage(browser: Browser): Promise<Page> {
  const response = await fetch(`${process.env.PIATARO_E2E_API}/auth/login`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ email: "seller@example.com", password: process.env.PIATARO_E2E_PASSWORD }),
  });
  const { token } = (await response.json()) as { token: string };
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  await context.addInitScript((t) => {
    localStorage.setItem("auth_token", t);
    localStorage.setItem("cookie_consent", "accepted");
  }, token);
  return context.newPage();
}

// Publishes for real, so it needs a freshly seeded database: the weekly limit counts it.
test("a published listing is in the list at once", async ({ browser }) => {
  const page = await sellerPage(browser);
  const title = "Font publicat acum câteva clipe";
  await page.goto("/cont/anunturi");
  await page.waitForLoadState("networkidle");
  await page.getByRole("main").getByRole("link", { name: "Adaugă anunț" }).first().click();
  await page.getByRole("button", { name: "Fonturi" }).click();
  await page.getByLabel("Titlu anunț*").fill(title);
  await page.getByLabel("Descriere*").fill("O descriere destul de lungă pentru un anunț.");
  await page.getByRole("button", { name: "Continuă" }).click();
  await page
    .locator('input[type="file"]')
    .setInputFiles({ name: "font.zip", mimeType: "application/zip", buffer: Buffer.from("bytes") });
  await expect(page.getByText("font.zip", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Continuă" }).click();
  await expect(page.getByRole("heading", { name: /imagini|fotografii/i })).toBeVisible();
  await page.getByRole("button", { name: "Continuă" }).click();
  await page.getByLabel("Preț (RON)").fill("12");
  await page.getByRole("button", { name: "Continuă" }).click();
  await page.getByRole("checkbox").click();
  await page.getByRole("button", { name: "Publică anunțul" }).click();
  await page.waitForURL(/\/anunturi\/[^/]+$/);
  // Back through the history, so the app keeps what it had already read.
  await page.goBack();
  await page.goBack();
  await page.waitForURL(/\/cont\/anunturi$/);
  await expect(page.getByRole("heading", { name: title })).toBeVisible();
  await page.context().close();
});

/** One paused listing, whose activation the server refuses with `status`. */
async function refusedActivation(page: Page, status: number) {
  await page.route(
    (url) => url.pathname === "/me/listings",
    (route) => {
      const paused = new URL(route.request().url()).searchParams.get("active") !== "true";
      const listings = paused ? [card(1, { active: false })] : [];
      return route.fulfill({ json: { listings, total_count: listings.length, total_pages: 1, page: 1 } });
    },
  );
  await page.route(
    (url) => url.pathname === "/listings/made-1/activate",
    (route) => route.fulfill({ status, json: { error: "the server's own words" } }),
  );
  await openMine(page);
  await page.getByRole("tab", { name: /Inactive/ }).click();
  await page.getByRole("button", { name: "Activează Anunțul 1" }).click();
}

test("activating a listing with no file says to add one", async ({ page }) => {
  await refusedActivation(page, 422);
  await expect(
    page.getByText("Adaugă cel puțin un fișier descărcabil înainte să activezi anunțul.").first(),
  ).toBeVisible();
});

test("activating a listing whose 30 days are over says to renew it", async ({ page }) => {
  await refusedActivation(page, 409);
  await expect(
    page.getByText("Cele 30 de zile ale anunțului au trecut. Reînnoiește-l din Expirate, apoi activează-l.").first(),
  ).toBeVisible();
});
