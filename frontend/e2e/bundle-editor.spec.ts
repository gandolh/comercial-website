import type { Page } from "@playwright/test";
import { test, expect, openScreen, IDS } from "./fixtures";

const SAVE = "Salvează pachetul";
const TOGGLE = "Acest anunț este un pachet";

/** The listing as the API gives it, with `is_bundle` as `flag()` says at the time of each read. */
async function asBundle(page: Page, flag: () => boolean) {
  await page.route(
    (url) => url.pathname === `/listings/${IDS.ownListing}`,
    async (route) => {
      if (route.request().method() !== "GET" || route.request().resourceType() === "document") return route.fallback();
      const response = await route.fetch();
      const listing = (await response.json()) as Record<string, unknown>;
      await route.fulfill({ response, json: { ...listing, is_bundle: flag() } });
    },
  );
}

async function openEditor(page: Page) {
  await openScreen(page, { name: "edit", path: `/anunturi/${IDS.ownListing}/editeaza`, signedIn: true });
  const section = page.locator("section", { has: page.getByRole("button", { name: SAVE }) });
  return {
    section,
    save: section.getByRole("button", { name: SAVE }),
    toggle: page.getByRole("switch", { name: TOGGLE }),
  };
}

test("Save stays off until the bundle's list has loaded, and while nothing is ticked", async ({ page }) => {
  await asBundle(page, () => true);
  let release = () => {};
  const held = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route(/\/bundle-items$/, async (route) => {
    await held;
    await route.fulfill({ json: [] });
  });
  const asked = page.waitForRequest(/\/bundle-items$/);
  const editor = openEditor(page);
  await asked;
  const save = page.getByRole("button", { name: SAVE });
  await expect(save).toBeDisabled();
  release();
  const { section } = await editor;
  const first = section.getByRole("checkbox").first();
  await first.click();
  await expect(save).toBeEnabled();
  await first.click();
  await expect(save).toBeDisabled();
});

test("a list that waits for the network shows no rows to tick", async ({ page, context }) => {
  await asBundle(page, () => false);
  const { section, save, toggle } = await openEditor(page);
  await context.setOffline(true);
  await toggle.click();
  await expect(section.getByText("Selectează activele incluse în pachet")).toBeVisible();
  await expect(section.getByRole("checkbox")).toHaveCount(0);
  await expect(save).toBeDisabled();
  await context.setOffline(false);
  await section.getByRole("checkbox").first().click();
  await expect(save).toBeEnabled();
});

test("with the switch off on a listing that isn't a bundle there is nothing to save", async ({ page }) => {
  await asBundle(page, () => false);
  const { section, save, toggle } = await openEditor(page);
  await expect(save).toBeDisabled();
  await toggle.click();
  await section.getByRole("checkbox").first().click();
  await expect(save).toBeEnabled();
  await toggle.click();
  await expect(save).toBeDisabled();
});

test("an untouched switch follows the listing when it is read again", async ({ page }) => {
  let bundle = false;
  await asBundle(page, () => bundle);
  const { save, toggle } = await openEditor(page);
  await expect(toggle).not.toBeChecked();
  bundle = true;
  // Saving the details reads the listing again, as it would after another tab made the bundle.
  await page.getByRole("button", { name: "Salvează modificările" }).first().click();
  await expect(toggle).toBeChecked();
  // Turning a bundle off is a change to save.
  await toggle.click();
  await expect(save).toBeEnabled();
});
