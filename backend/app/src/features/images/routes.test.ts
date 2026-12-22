import Database from "better-sqlite3";
import { mkdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, it, expect } from "vitest";
import { runMigrations } from "../../db/migrator.js";
import { startTestApp } from "../../testing/test-app.js";

describe("the image reorder's schema", () => {
  it("answers a malformed body 422 with the first issue's message, before it asks for a session", async () => {
    const t = await startTestApp();
    for (const headers of [{}, t.bearer("someone")]) {
      const res = await t.app.inject({
        method: "PATCH",
        url: "/listings/some-listing/images/reorder",
        headers,
        payload: { order: "not-a-list" },
      });
      expect([res.statusCode, res.json()]).toEqual([422, { error: "Invalid input: expected array, received string" }]);
    }
    const signedOut = await t.app.inject({
      method: "PATCH",
      url: "/listings/some-listing/images/reorder",
      payload: { order: ["an-image"] },
    });
    expect(signedOut.statusCode).toBe(401);
    await t.app.close();
  });
});

const COVER_MIGRATION = "20261222000000_listing_image_covers.sql";
const migrationsDir = fileURLToPath(new URL("../../../../migrations", import.meta.url));

type TestApp = Awaited<ReturnType<typeof startTestApp>>;

async function seedListings(t: TestApp, images: Record<string, number[]>) {
  await t.ctx.db
    .insertInto("users")
    .values({ id: "seller", email: "seller@test.ro", password_hash: "x", email_verified: 1 })
    .execute();
  for (const [listingId, positions] of Object.entries(images)) {
    await t.ctx.db
      .insertInto("listings")
      .values({
        id: listingId,
        user_id: "seller",
        title: `Anunț ${listingId}`,
        description: "Un anunț de test cu poze",
        price_ron: 10,
        category: "grafica",
        expires_at: new Date(Date.now() + 86400_000).toISOString(),
      })
      .execute();
    for (const position of positions) {
      const id = `${listingId}-${position}`;
      await t.ctx.db
        .insertInto("listing_images")
        .values({ id, listing_id: listingId, s3_key: `${id}.png`, position })
        .execute();
    }
  }
}

async function positions(t: TestApp, listingId: string) {
  const rows = await t.ctx.db
    .selectFrom("listing_images")
    .select(["id", "position"])
    .where("listing_id", "=", listingId)
    .orderBy("position", "asc")
    .execute();
  return rows.map((r) => [r.id, r.position]);
}

describe("deleting a listing's first picture", () => {
  it("makes the second one the card's cover and renumbers the rest from 0", async () => {
    const t = await startTestApp();
    await seedListings(t, { shop: [0, 1, 2] });
    const res = await t.app.inject({
      method: "DELETE",
      url: "/listings/shop/images/shop-0",
      headers: t.bearer("seller"),
    });
    expect(res.statusCode).toBe(200);
    const cards = (await t.app.inject({ method: "GET", url: "/listings" })).json<{
      listings: { id: string; cover_url: string }[];
    }>();
    expect(cards.listings.find((c) => c.id === "shop")?.cover_url).toBe("http://localhost:8080/uploads/shop-1.png");
    expect(await positions(t, "shop")).toEqual([
      ["shop-1", 0],
      ["shop-2", 1],
    ]);
    await t.app.close();
  });
});

describe("the cover repair migration", () => {
  it("renumbers only the listings with no position 0, keeps their order, and changes nothing the second time", async () => {
    const t = await startTestApp();
    await seedListings(t, { headless: [3, 1, 4], shifted: [1, 2], gap: [0, 2], right: [0, 1], bare: [] });
    const sqlite = new Database(t.config.databasePath);
    for (let run = 0; run < 2; run++) {
      sqlite.prepare("DELETE FROM _migrations WHERE name = ?").run(COVER_MIGRATION);
      expect(runMigrations(sqlite, migrationsDir)).toEqual([COVER_MIGRATION]);
      expect(await positions(t, "headless")).toEqual([
        ["headless-1", 0],
        ["headless-3", 1],
        ["headless-4", 2],
      ]);
      expect(await positions(t, "shifted")).toEqual([
        ["shifted-1", 0],
        ["shifted-2", 1],
      ]);
      expect(await positions(t, "gap")).toEqual([
        ["gap-0", 0],
        ["gap-2", 2],
      ]);
      expect(await positions(t, "right")).toEqual([
        ["right-0", 0],
        ["right-1", 1],
      ]);
      expect(await positions(t, "bare")).toEqual([]);
    }
    sqlite.close();
    await t.app.close();
  });
});

describe("deleting a picture whose file can't be removed", () => {
  it("removes the row and answers 200", async () => {
    const t = await startTestApp();
    await seedListings(t, { shop: [0, 1] });
    // A folder where the file should be: it can't be removed as a file.
    await mkdir(path.join(t.config.uploadsDir, "shop-0.png"), { recursive: true });
    const res = await t.app.inject({
      method: "DELETE",
      url: "/listings/shop/images/shop-0",
      headers: t.bearer("seller"),
    });
    expect(res.statusCode).toBe(200);
    expect(await positions(t, "shop")).toEqual([["shop-1", 0]]);
    await t.app.close();
  });
});

describe("an order that doesn't name every picture once", () => {
  it.each([
    ["only some of them", ["shop-2", "shop-1"]],
    ["one of them twice", ["shop-2", "shop-1", "shop-1"]],
    ["all and one again", ["shop-2", "shop-1", "shop-0", "shop-0"]],
  ])("is refused with a 422: %s", async (_name, order) => {
    const t = await startTestApp();
    await seedListings(t, { shop: [0, 1, 2] });
    const res = await t.app.inject({
      method: "PATCH",
      url: "/listings/shop/images/reorder",
      headers: t.bearer("seller"),
      payload: { order },
    });
    expect(res.statusCode).toBe(422);
    expect(await positions(t, "shop")).toEqual([
      ["shop-0", 0],
      ["shop-1", 1],
      ["shop-2", 2],
    ]);
    await t.app.close();
  });
});
