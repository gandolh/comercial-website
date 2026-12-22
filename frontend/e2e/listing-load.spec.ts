import { test, expect, openScreen, IDS } from "./fixtures";

const listingPath = new RegExp(`/listings/${IDS.listing}$`);
const isListing = (url: URL) => listingPath.test(url.pathname) && !url.pathname.includes("/anunturi/");

test("a listing that fails to load is not called gone", async ({ page }) => {
  await page.route(isListing, (route) => route.fulfill({ status: 500, body: "{}" }));
  await openScreen(page, { name: "detail", path: `/anunturi/${IDS.listing}` });
  await expect(page.getByText("Nu am putut încărca anunțul.")).toBeVisible();
  await expect(page.getByText("Anunțul nu a fost găsit sau a fost dezactivat.")).toHaveCount(0);
});

test("a refetch that fails keeps the page and what was typed", async ({ page }) => {
  await page.clock.install();
  await openScreen(page, { name: "detail", path: `/anunturi/${IDS.listing}`, signedIn: true });
  const reviews = page.getByRole("region", { name: /recenzii/i });
  const edit = reviews.getByRole("button", { name: "Editează", exact: true });
  if ((await edit.count()) > 0) await edit.click();
  const field = reviews.locator("textarea");
  await field.fill("Scriu o recenzie și mă întorc.");

  await page.route(isListing, (route) => route.fulfill({ status: 500, body: "{}" }));
  await page.clock.fastForward("06:00");
  const failed = page.waitForResponse((r) => listingPath.test(r.url()) && r.status() === 500);
  await page.evaluate(() => window.dispatchEvent(new Event("visibilitychange")));
  await failed;
  await page.clock.fastForward("00:10");
  await page.waitForLoadState("networkidle");
  await expect(field).toHaveValue("Scriu o recenzie și mă întorc.");
});
