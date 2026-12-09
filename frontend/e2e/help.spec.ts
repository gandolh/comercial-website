import { expect, test } from "@playwright/test";

test("the help page lists no question about features the demo lacks, and the download answer names Comenzile mele", async ({
  page,
}) => {
  await page.goto("/ajutor");
  const main = page.locator("main");
  await expect(main.getByRole("heading", { name: "Cumpărare și descărcări" })).toBeVisible();
  await expect(main).not.toContainText("Înregistrare");
  await expect(main).not.toContainText("Am uitat parola");
  await expect(main).not.toContainText("Ce metode de plată");
  await expect(main).not.toContainText("malware");

  await main.getByRole("button", { name: "Cum descarc un activ achiziționat?" }).click();
  await expect(main).toContainText("Comenzile mele, din meniul contului");
});
