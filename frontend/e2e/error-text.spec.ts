import { test, expect, openScreen, IDS } from "./fixtures";

const UNBOUGHT = "20000000000000000000000000000005";

test("a refused order shows the Romanian line, not the server's English", async ({ page }) => {
  await page.route(/\/orders$/, (route) =>
    route.request().method() === "POST"
      ? route.fulfill({ status: 404, contentType: "application/json", body: '{"error":"not found"}' })
      : route.fallback(),
  );
  await openScreen(page, { name: "detail", path: `/anunturi/${UNBOUGHT}`, signedIn: true });
  await page
    .getByRole("button", { name: /cumpără/i })
    .first()
    .click();
  await expect(page.getByRole("alert").filter({ hasText: "Eroare la inițierea plății." }).first()).toBeVisible();
  await expect(page.getByText("not found")).toHaveCount(0);
});

test("a refused review shows the Romanian line, not the server's English", async ({ page }) => {
  await page.route(/\/listings\/[^/]+\/reviews$/, (route) =>
    route.request().method() === "POST"
      ? route.fulfill({ status: 403, contentType: "application/json", body: '{"error":"forbidden"}' })
      : route.fallback(),
  );
  await openScreen(page, { name: "detail", path: `/anunturi/${IDS.listing}`, signedIn: true });
  const reviews = page.getByRole("region", { name: /recenzii/i });
  const edit = reviews.getByRole("button", { name: "Editează", exact: true });
  if ((await edit.count()) > 0) await edit.click();
  await reviews.getByRole("radio", { name: "4 stele" }).click();
  await reviews.getByRole("button", { name: /^(Trimite|Actualizează) recenzia$/ }).click();
  await expect(reviews.getByRole("alert")).toHaveText("Eroare la trimiterea recenziei. Încearcă din nou.");
  await expect(page.getByText("forbidden")).toHaveCount(0);
});
