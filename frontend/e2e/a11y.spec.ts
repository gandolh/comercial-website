import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";
import { test, expect, IDS, SCREENS, openScreen, type Screen, type Theme } from "./fixtures";

const TAGS = ["wcag2a", "wcag2aa", "wcag21aa"];

const EXCLUDED_RULES: string[] = [];

const SIZES = [
  [1280, 800],
  [390, 844],
] as const;

const THEMES: Theme[] = ["light", "dark"];

const PUBLIC: Screen[] = SCREENS.filter((s) => !s.signedIn || s.name === "detail").map((s) => ({
  ...s,
  signedIn: false,
}));

const SIGNED_IN: Screen[] = [
  ...SCREENS.filter((s) => s.signedIn),
  { name: "order-confirmation-paid", path: `/comenzi/confirmare?order_id=${IDS.paidOrder}`, signedIn: true },
  { name: "conversation", path: `/mesaje/${IDS.conversation}`, signedIn: true },
];

const home: Screen = { name: "home", path: "/" };

async function seriousViolations(page: Page) {
  const results = await new AxeBuilder({ page }).withTags(TAGS).disableRules(EXCLUDED_RULES).analyze();
  return results.violations
    .filter((v) => v.impact === "serious" || v.impact === "critical")
    .map((v) => `${v.id} (${v.impact}): ${v.nodes.map((n) => n.target.join(" ")).join(" | ")}`);
}

for (const screen of PUBLIC) {
  for (const [width, height] of SIZES) {
    for (const theme of THEMES) {
      test(`${screen.name} ${width} ${theme}: no serious or critical axe violation`, async ({ page }) => {
        await page.setViewportSize({ width, height });
        await openScreen(page, screen, theme);
        expect(await seriousViolations(page)).toEqual([]);
      });
    }
  }
}

for (const screen of SIGNED_IN) {
  for (const [width, height] of SIZES) {
    for (const theme of THEMES) {
      test(`${screen.name} signed in ${width} ${theme}: no serious or critical axe violation`, async ({ page }) => {
        await page.setViewportSize({ width, height });
        await openScreen(page, screen, theme);
        await expect(page).not.toHaveURL(/\/autentificare/);
        await expect(page.locator("header").getByRole("link", { name: "Adaugă anunț" })).toBeVisible();
        expect(await seriousViolations(page)).toEqual([]);
      });
    }
  }
}

for (const theme of THEMES) {
  test(`the cookie banner, ${theme}: no serious or critical axe violation`, async ({ page }) => {
    await page.addInitScript((t) => localStorage.setItem("piataro.theme", t), theme);
    await page.goto("/");
    await expect(page.getByRole("dialog")).toBeVisible();
    expect(await seriousViolations(page)).toEqual([]);
  });
}

test("Esc closes the cookie banner without recording a choice", async ({ page }) => {
  await page.goto("/");
  const banner = page.getByRole("dialog", { name: "Notificare cookie-uri" });
  await banner.getByRole("button", { name: "Respinge toate" }).focus();
  await page.keyboard.press("Escape");
  await expect(banner).toBeHidden();
  expect(await page.evaluate(() => localStorage.getItem("cookie_consent"))).toBeNull();
});

for (const [width, height] of SIZES) {
  test(`${width}: the first Tab stop is the skip link, and it lands on main`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await openScreen(page, home);
    await page.keyboard.press("Tab");
    const skip = page.getByRole("link", { name: "Sari la conținut" });
    await expect(skip).toBeFocused();
    const box = await skip.boundingBox();
    expect(box && box.width).toBeGreaterThan(40);
    expect(await skip.evaluate((el) => getComputedStyle(el).outlineStyle)).not.toBe("none");
    await page.keyboard.press("Enter");
    expect(await page.evaluate(() => document.activeElement?.tagName)).toBe("MAIN");
    await page.keyboard.press("Tab");
    expect(await page.evaluate(() => !!document.activeElement?.closest("main"))).toBe(true);
  });
}

test("the footer: theme, then share, then email, each named and each doing something", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.addInitScript(() => {
    delete (Navigator.prototype as { share?: unknown }).share;
  });
  await openScreen(page, home);
  const footer = page.locator("footer");
  await footer.getByRole("radio", { checked: true }).focus();
  await page.keyboard.press("Tab");
  const share = footer.getByRole("button", { name: "Distribuie pagina" });
  await expect(share).toBeFocused();
  await page.keyboard.press("Tab");
  const email = footer.getByRole("link", { name: "Trimite un email" });
  await expect(email).toBeFocused();
  await expect(email).toHaveAttribute("href", /^mailto:/);

  await share.click();
  await expect(page.getByText("Am copiat adresa paginii.")).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(page.url());
});

const signin: Screen = { name: "signin", path: "/autentificare" };

test("the sign-in form ties each error to its field", async ({ page }) => {
  await openScreen(page, signin);
  await page.getByRole("button", { name: "Autentifică-te" }).click();
  const email = page.getByLabel("Email");
  await expect(email).toHaveAttribute("aria-invalid", "true");
  const message = await email.getAttribute("aria-describedby");
  await expect(page.locator(`[id="${message}"]`)).toHaveAttribute("role", "alert");
});

test("a wrong password is announced, and the page stays", async ({ page }) => {
  await page.route("**/auth/login", (route) =>
    route.fulfill({
      status: 401,
      contentType: "application/json",
      headers: { "access-control-allow-origin": route.request().headers().origin ?? "*" },
      body: JSON.stringify({ error: "Invalid credentials" }),
    }),
  );
  await openScreen(page, signin);
  await page.getByLabel("Email").fill("demo@example.com");
  await page.getByLabel("Parolă").fill("not-the-password");
  await page.getByRole("button", { name: "Autentifică-te" }).click();
  await expect(page.getByRole("alert")).toHaveText("Email sau parolă incorectă. Încearcă din nou.");
  await expect(page).toHaveURL(/\/autentificare$/);
});

test("signed in, the bar has no notifications button", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await openScreen(page, { ...home, signedIn: true });
  await expect(page.getByRole("link", { name: "Adaugă anunț" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Notificări" })).toHaveCount(0);
});

test("Tab from the skip link reaches the cookie banner next", async ({ page }) => {
  await page.goto("/");
  const banner = page.getByRole("dialog", { name: "Notificare cookie-uri" });
  await expect(banner).toBeVisible();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Sari la conținut" })).toBeFocused();
  await page.keyboard.press("Tab");
  expect(await page.evaluate(() => !!document.activeElement?.closest('[role="dialog"]'))).toBe(true);
});

const closers = [
  { name: "Esc", close: (page: Page) => page.keyboard.press("Escape") },
  { name: "Respinge toate", close: (page: Page) => page.keyboard.press("Enter") },
  { name: "Acceptă toate", close: (page: Page) => page.keyboard.press("Enter") },
];

for (const closer of closers) {
  test(`closing the cookie banner with ${closer.name} leaves focus on main`, async ({ page }) => {
    await page.goto("/");
    const banner = page.getByRole("dialog", { name: "Notificare cookie-uri" });
    await expect(banner).toBeVisible();
    await page.keyboard.press("Tab");
    await page.keyboard.press("Tab");
    if (closer.name !== "Esc") await banner.getByRole("button", { name: closer.name }).focus();
    await closer.close(page);
    await expect(banner).toBeHidden();
    expect(await page.evaluate(() => document.activeElement?.tagName)).toBe("MAIN");
  });
}

test("closing the cookie banner returns focus to the element it came from", async ({ page }) => {
  await page.goto("/");
  const banner = page.getByRole("dialog", { name: "Notificare cookie-uri" });
  await expect(banner).toBeVisible();
  const link = page.locator("header").getByRole("link").first();
  await link.focus();
  await banner.getByRole("button", { name: "Respinge toate" }).focus();
  await page.keyboard.press("Escape");
  await expect(banner).toBeHidden();
  await expect(link).toBeFocused();
});

test("the account menu lists Comenzile mele between Anunțurile mele and Setări, and it opens the orders", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await openScreen(page, { ...home, signedIn: true });
  await page.getByRole("button", { name: "Profil" }).click();
  const names = await page.getByRole("menuitem").allTextContents();
  const labels = names.map((n) => n.replace(/^[a-z_0-9]+/, "").trim());
  expect(labels.slice(0, 4)).toEqual(["Contul meu", "Anunțurile mele", "Comenzile mele", "Setări"]);
  await page.getByRole("menuitem", { name: /Comenzile mele/ }).click();
  await expect(page).toHaveURL(/\/comenzi$/);
});
