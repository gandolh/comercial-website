import { test, expect, openScreen, IDS } from "./fixtures";

interface ApiConversation {
  listing: { listing_hidden: boolean };
}

test("a conversation about a hidden listing has no link to its page", async ({ page }) => {
  await page.route(
    (url) => url.pathname.endsWith("/conversations"),
    async (route) => {
      const response = await route.fetch();
      const conversations = (await response.json()) as ApiConversation[];
      const json = conversations.map((c) => ({ ...c, listing: { ...c.listing, listing_hidden: true } }));
      await route.fulfill({ response, json });
    },
  );
  await openScreen(page, { name: "conversation", path: `/mesaje/${IDS.conversation}`, signedIn: true });
  await expect(page.getByRole("log")).toBeVisible();
  await expect(page.getByRole("link", { name: "Vezi anunțul" })).toHaveCount(0);
});

test("a conversation about a listing that is up links to its page", async ({ page }) => {
  await openScreen(page, { name: "conversation", path: `/mesaje/${IDS.conversation}`, signedIn: true });
  await expect(page.getByRole("log")).toBeVisible();
  await expect(page.getByRole("link", { name: "Vezi anunțul" })).toHaveCount(1);
});
