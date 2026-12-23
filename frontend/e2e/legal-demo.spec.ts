import { expect, test } from "@playwright/test";

const DEMO =
  "Mercatus este o demonstrație. Conturile noi nu sunt deschise, plățile sunt simulate, iar firma și adresele de e-mail sunt exemple.";

for (const path of ["/termeni", "/confidentialitate", "/politica-cookies"]) {
  test(`${path} says that this is a demo`, async ({ page }) => {
    await page.goto(path);
    await expect(page.locator("main header").getByText(DEMO)).toBeVisible();
  });
}

test("the privacy and cookie pages promise no retention times and no button that isn't there", async ({ page }) => {
  await page.goto("/confidentialitate");
  const main = page.locator("main");
  await expect(main.getByRole("heading", { name: "6. Plângeri" })).toBeVisible();
  await expect(main).not.toContainText("Retenție");
  await expect(main).not.toContainText("30 de zile");

  await page.goto("/politica-cookies");
  await expect(main.getByRole("heading", { name: "Ce cookie-uri folosim" })).toBeVisible();
  await expect(main).not.toContainText("Gestionează");
  await expect(main).not.toContainText("30 de zile");
});

test("the contact and help pages promise no answer", async ({ page }) => {
  for (const path of ["/contact", "/ajutor"]) {
    await page.goto(path);
    const main = page.locator("main");
    await expect(main).toContainText("Mercatus este o demonstrație");
    await expect(main).not.toContainText("zile lucrătoare");
  }
});
