import { truncate, writeFile } from "node:fs/promises";
import type { Locator, Page, Route } from "@playwright/test";
import { test, expect, openScreen, IDS } from "./fixtures";

const RETRY = "Încearcă din nou";
const SHOTS = process.env.PIATARO_E2E_SHOTS;

/** The part of the page around `at`, at a phone's size and a desktop's. */
async function shoot(page: Page, name: string, at: Locator) {
  const before = page.viewportSize();
  for (const [width, height] of [
    [390, 844],
    [1280, 800],
  ] as const) {
    await page.setViewportSize({ width, height });
    await at.scrollIntoViewIfNeeded();
    await page.screenshot({ path: `${SHOTS}/${name}-${width}.png` });
  }
  if (before) await page.setViewportSize(before);
}

/** The API's answers to these paths are 500 until `up()`. */
async function down(page: Page, path: RegExp, method = "GET") {
  let broken = true;
  await page.route(
    (url) => path.test(url.pathname),
    async (route: Route) => {
      const request = route.request();
      if (!broken || request.method() !== method || request.resourceType() === "document") return route.fallback();
      await route.fulfill({ status: 500, body: "{}" });
    },
  );
  return {
    up: () => {
      broken = false;
    },
  };
}

test("an inbox that fails to load says so, and the button loads it", async ({ page }) => {
  const api = await down(page, /\/conversations$/);
  await openScreen(page, { name: "messages", path: "/mesaje", signedIn: true });
  await expect(page.getByText("Nu am putut încărca conversațiile.")).toBeVisible();
  await expect(page.getByText("Nu ai nicio conversație încă.")).toHaveCount(0);
  api.up();
  await page.getByRole("button", { name: RETRY }).click();
  await expect(page.locator("aside a").first()).toBeVisible();
});

test("a failed refresh of the inbox keeps the list on screen", async ({ page }) => {
  await page.clock.install();
  await openScreen(page, { name: "messages", path: "/mesaje", signedIn: true });
  const first = page.locator("aside a").first();
  await expect(first).toBeVisible();
  await down(page, /\/conversations$/);
  const failed = page.waitForResponse((r) => r.url().endsWith("/conversations") && r.status() === 500);
  await page.clock.fastForward("00:31");
  await failed;
  await page.clock.fastForward("00:05");
  await expect(first).toBeVisible();
  await expect(page.getByText("Nu am putut încărca conversațiile.")).toHaveCount(0);
});

test("the dashboard's box says when it could not load", async ({ page }) => {
  const api = await down(page, /\/conversations$/);
  await openScreen(page, { name: "dashboard", path: "/cont", signedIn: true });
  await expect(page.getByText("Nu am putut încărca conversațiile.")).toBeVisible();
  await expect(page.getByText("Nu ai conversații recente")).toHaveCount(0);
  api.up();
  await page.getByRole("button", { name: RETRY }).click();
  await expect(page.getByRole("heading", { name: "Conversații recente" })).toBeVisible();
});

test("a conversation whose messages fail to load says so, and the button loads them", async ({ page }) => {
  const api = await down(page, /\/messages$/);
  await openScreen(page, { name: "conversation", path: `/mesaje/${IDS.conversation}`, signedIn: true });
  await expect(page.getByText("Nu am putut încărca conversația.")).toBeVisible();
  api.up();
  await page.getByRole("button", { name: RETRY }).click();
  await expect(page.getByRole("log")).toBeVisible();
});

test("a conversation that doesn't exist says so and links to the inbox", async ({ page }) => {
  await openScreen(page, { name: "conversation", path: "/mesaje/nu-exista", signedIn: true });
  await expect(page.getByText("Conversația nu a fost găsită")).toBeVisible();
  await page.getByRole("main").getByRole("link", { name: "Înapoi la mesaje" }).last().click();
  await expect(page).toHaveURL(/\/mesaje$/);
});

test("a message that isn't sent says so and stays in the field", async ({ page }) => {
  await openScreen(page, { name: "conversation", path: `/mesaje/${IDS.conversation}`, signedIn: true });
  await down(page, /\/messages$/, "POST");
  const field = page.getByRole("textbox", { name: "Mesajul tău" });
  await field.fill("Mai este valabil?");
  await page.getByRole("button", { name: "Trimite mesajul" }).click();
  await expect(page.getByText("Nu am putut trimite mesajul. Încearcă din nou.").first()).toBeVisible();
  await expect(field).toHaveValue("Mai este valabil?");
});

test("a seller's page that fails to load is not called missing", async ({ page }) => {
  const api = await down(page, new RegExp(`/users/${IDS.seller}(/public)?$`));
  await openScreen(page, { name: "profile", path: `/utilizator/${IDS.seller}` });
  await expect(page.getByText("Nu am putut încărca profilul.")).toBeVisible();
  await expect(page.getByText("Utilizator negăsit")).toHaveCount(0);
  api.up();
  await page.getByRole("button", { name: RETRY }).click();
  await expect(page.getByRole("heading", { name: "Anunțurile acestui vânzător" })).toBeVisible();
});

test("a seller's listings that fail to load are not called none", async ({ page }) => {
  await down(page, /\/listings$/);
  await openScreen(page, { name: "profile", path: `/utilizator/${IDS.seller}` });
  await expect(page.getByText("Nu am putut încărca anunțurile.")).toBeVisible();
  await expect(page.getByText("Acest vânzător nu are niciun anunț activ momentan.")).toHaveCount(0);
});

test("a seller who doesn't exist is not found", async ({ page }) => {
  await openScreen(page, { name: "profile", path: "/utilizator/nu-exista" });
  await expect(page.getByText("Utilizator negăsit")).toBeVisible();
});

test("earnings that fail to load say so, and the button loads them", async ({ page }) => {
  const api = await down(page, /\/earnings$/);
  await openScreen(page, { name: "dashboard", path: "/cont", signedIn: true });
  await expect(page.getByText("Nu am putut încărca câștigurile.")).toBeVisible();
  api.up();
  await page.getByRole("button", { name: RETRY }).click();
  await expect(page.getByRole("button", { name: "Retrage (simulat)" })).toBeVisible();
});

test("a payout that isn't made says so", async ({ page }) => {
  await page.route(
    (url) => url.pathname.endsWith("/earnings"),
    async (route) => {
      const response = await route.fetch();
      await route.fulfill({ response, json: { ...((await response.json()) as object), balance_ron: 20 } });
    },
  );
  await down(page, /\/payouts$/, "POST");
  await openScreen(page, { name: "dashboard", path: "/cont", signedIn: true });
  await page.getByRole("button", { name: "Retrage (simulat)" }).click();
  await expect(page.getByText("Retragerea nu a reușit. Încearcă din nou.").first()).toBeVisible();
});

test("a review that isn't deleted says so", async ({ page }) => {
  await openScreen(page, { name: "detail", path: `/anunturi/${IDS.listing}`, signedIn: true });
  await down(page, /\/reviews(\/[^/]*)?$/, "DELETE");
  const reviews = page.getByRole("region", { name: /recenzii/i });
  const remove = reviews.getByRole("button", { name: "Șterge" });
  if ((await remove.count()) === 0) {
    await reviews.getByRole("radio").last().click({ force: true });
    await reviews.locator("textarea").fill("Fișiere bune, le folosesc.");
    await reviews.getByRole("button", { name: /Publică|Trimite|Adaugă/ }).click();
  }
  await remove.click();
  await expect(page.getByText("Nu am putut șterge recenzia. Încearcă din nou.").first()).toBeVisible();
});

test("a conversation that doesn't exist stays said while the inbox is asked for again", async ({ page }) => {
  await page.clock.install();
  await openScreen(page, { name: "conversation", path: "/mesaje/nu-exista", signedIn: true });
  const missing = page.getByText("Conversația nu a fost găsită");
  await expect(missing).toBeVisible();
  let answer: () => void = () => {};
  const held = new Promise<void>((resolve) => (answer = resolve));
  await page.route(
    (url) => url.pathname.endsWith("/conversations"),
    async (route: Route) => {
      await held;
      await route.fallback();
    },
  );
  const asked = page.waitForRequest((r) => r.url().endsWith("/conversations"));
  await page.clock.fastForward("00:31");
  await asked;
  // Long enough for the page to draw what it shows while the request is open.
  await page.waitForTimeout(500);
  expect(await missing.isVisible()).toBe(true);
  answer();
});

test("reviews that fail to load say so, and the button loads them", async ({ page }) => {
  const api = await down(page, /\/reviews$/);
  await openScreen(page, { name: "detail", path: `/anunturi/${IDS.listing}`, signedIn: true });
  await expect(page.getByText("Nu am putut încărca recenziile.")).toBeVisible();
  await expect(page.getByText(/Nu există recenzii încă/)).toHaveCount(0);
  if (SHOTS) await shoot(page, "reviews-failed", page.getByText("Nu am putut încărca recenziile."));
  api.up();
  await page.getByRole("button", { name: RETRY }).click();
  await expect(page.getByRole("list", { name: "Recenzii cumpărători" })).toBeVisible();
});

test("a listing with a day and a half left says 1 zi", async ({ page }) => {
  await page.route(
    (url) => url.pathname.endsWith("/me/listings"),
    async (route: Route) => {
      const response = await route.fetch();
      const body = (await response.json()) as { listings: { expires_at: string }[] };
      const expires_at = new Date(Date.now() + 36 * 3600_000).toISOString();
      await route.fulfill({ response, json: { ...body, listings: body.listings.map((l) => ({ ...l, expires_at })) } });
    },
  );
  await openScreen(page, { name: "my-listings", path: "/cont/anunturi", signedIn: true });
  await expect(page.getByRole("button", { name: /^Expiră în 1 zi \./ }).first()).toBeVisible();
});

for (const button of ["card", "list"] as const) {
  test(`a download that fails from the ${button} says so`, async ({ page }) => {
    await openScreen(page, { name: "detail", path: `/anunturi/${IDS.listing}`, signedIn: true });
    await down(page, /\/assets\/[^/]+\/download$/);
    const buttons = {
      card: page.getByRole("region", { name: "Preț" }).getByRole("button", { name: /^Descarcă/ }),
      list: page.getByRole("button", { name: /^Descarcă .+\.zip$/ }).first(),
    };
    await buttons[button].click();
    const message = page.getByText("Nu am putut descărca fișierul. Încearcă din nou.").first();
    await expect(message).toBeVisible();
    if (SHOTS && button === "card") await shoot(page, "download-failed", message);
  });
}

test("a file over 500 MB is refused before it is sent", async ({ page }) => {
  // Sparse: it takes no room on the disk.
  const big = test.info().outputPath("prea-mare.zip");
  await writeFile(big, "");
  await truncate(big, 500 * 1024 * 1024 + 1);
  let sent = 0;
  page.on("request", (r) => {
    if (r.method() === "POST" && r.url().endsWith("/assets")) sent++;
  });
  await openScreen(page, { name: "edit", path: `/anunturi/${IDS.ownListing}/editeaza`, signedIn: true });
  await page.locator('input[type="file"][accept="*/*"]').setInputFiles(big);
  const message = page.getByRole("alert").filter({ hasText: "Fișierul depășește 500 MB" });
  await expect(message).toBeVisible();
  expect(sent).toBe(0);
  if (SHOTS) await shoot(page, "file-too-large", message);
});
