import { test, expect, openScreen, IDS } from "./fixtures";

interface ApiOrder {
  id: string;
  listing_title: string | null;
  listing_hidden: boolean;
  listing_open: boolean;
}

test("a paid order whose listing was deleted keeps its title as plain text and its files to download", async ({
  page,
}) => {
  let title = "";
  await page.route(
    (url) => url.pathname.endsWith("/orders"),
    async (route) => {
      if (route.request().method() !== "GET") return route.fallback();
      const response = await route.fetch();
      const orders = (await response.json()) as ApiOrder[];
      // Only the seed's order: what other specs bought in the same database stays out of the page.
      const json = orders.filter((order) => order.id === IDS.paidOrder);
      title = json[0]?.listing_title ?? "";
      // What the API answers for a deleted listing.
      const deleted = { listing_hidden: true, listing_open: false };
      await route.fulfill({ response, json: json.map((order) => ({ ...order, ...deleted })) });
    },
  );
  await openScreen(page, { name: "orders", path: "/comenzi", signedIn: true });
  // The list can be asked for after the network has been quiet once, on a loaded machine.
  await expect.poll(() => title, "the dev seed's paid order has a title").not.toBe("");

  const heading = page.getByRole("heading", { name: title, exact: true });
  const order = page.getByRole("listitem").filter({ has: heading });
  await expect(heading).toBeVisible();
  await expect(order.getByRole("link")).toHaveCount(0);

  const button = order.getByRole("button", { name: /^Descarcă „.+”$/ }).first();
  await expect(button).toBeVisible();
  const label = (await button.getAttribute("aria-label")) ?? "";
  const filename = label.slice("Descarcă „".length, -1);
  const [file] = await Promise.all([page.waitForEvent("download"), button.click()]);
  expect(file.suggestedFilename()).toBe(filename);
});
