import { describe, it, expect, afterEach, beforeEach } from "vitest";
import { mkdirSync, writeFileSync } from "node:fs";
import Database from "better-sqlite3";
import { Kysely, SqliteDialect, sql } from "kysely";
import { runMigrations } from "../../db/migrator.js";
import { BundlesRepository } from "../../db/bundles-store.js";
import { startTestApp } from "../../testing/test-app.js";
import type { Database as DbSchema } from "../../db/schema.js";
import path from "node:path";
import { fileURLToPath } from "node:url";

function buildInMemoryDb() {
  const sqliteDb = new Database(":memory:");
  const here = path.dirname(fileURLToPath(import.meta.url));
  const migrationsDir = path.resolve(here, "../../../../migrations");
  runMigrations(sqliteDb, migrationsDir);

  const db = new Kysely<DbSchema>({
    dialect: new SqliteDialect({ database: sqliteDb }),
  });
  return db;
}

async function createUser(db: Kysely<DbSchema>, email: string): Promise<string> {
  const row = await db
    .insertInto("users")
    .values({
      email,
      password_hash: "hash",
      display_name: "Test User",
    })
    .returning("id")
    .executeTakeFirstOrThrow();
  return row.id;
}

async function createListing(
  db: Kysely<DbSchema>,
  userId: string,
  title: string,
  priceRon: number | null = null,
): Promise<string> {
  const expires = new Date();
  expires.setDate(expires.getDate() + 30);

  const row = await db
    .insertInto("listings")
    .values({
      user_id: userId,
      title,
      description: "test",
      price_ron: priceRon,
      category: "software",
      active: 1,
      expires_at: expires.toISOString(),
    })
    .returning("id")
    .executeTakeFirstOrThrow();
  return row.id;
}

async function createBundleOrder(
  db: Kysely<DbSchema>,
  status: "pending" | "paid",
  buyerUserId: string,
  listingId: string,
  sellerUserId: string,
  childListingId: string,
): Promise<void> {
  const row = await db
    .insertInto("orders")
    .values({
      buyer_user_id: buyerUserId,
      listing_id: listingId,
      seller_user_id: sellerUserId,
      amount_ron: 50,
      currency: "RON",
      status,
      provider: "fake",
      paid_at: status === "paid" ? new Date().toISOString() : null,
    })
    .returning("id")
    .executeTakeFirstOrThrow();
  await db.insertInto("order_items").values({ order_id: row.id, listing_id: childListingId, position: 0 }).execute();
}

describe("BundlesRepository", () => {
  let db: Kysely<DbSchema>;
  let bundlesRepo: BundlesRepository;

  let sellerUserId: string;
  let buyerUserId: string;
  let nonBuyerUserId: string;
  let bundleListingId: string;
  let childListingId: string;

  beforeEach(async () => {
    db = buildInMemoryDb();
    bundlesRepo = new BundlesRepository(db);

    sellerUserId = await createUser(db, "bundle-seller@test.invalid");
    buyerUserId = await createUser(db, "bundle-buyer@test.invalid");
    nonBuyerUserId = await createUser(db, "bundle-nonbuyer@test.invalid");

    bundleListingId = await createListing(db, sellerUserId, "Pachet Nuntă", 200);
    childListingId = await createListing(db, sellerUserId, "Template Invitație", 50);
  });

  describe("setBundleItems", () => {
    it("sets child items and marks parent as is_bundle=1", async () => {
      await bundlesRepo.setBundleItems(bundleListingId, [childListingId]);

      const parent = await db
        .selectFrom("listings")
        .select(["id", "is_bundle"])
        .where("id", "=", bundleListingId)
        .executeTakeFirstOrThrow();

      expect(Number(parent.is_bundle)).toBe(1);

      const items = await db
        .selectFrom("bundle_items")
        .selectAll()
        .where("bundle_listing_id", "=", bundleListingId)
        .execute();

      expect(items).toHaveLength(1);
      expect(items[0]!.child_listing_id).toBe(childListingId);
    });

    it("replaces existing child items when called again", async () => {
      const anotherChildId = await createListing(db, sellerUserId, "Fotografie Nuntă", 30);

      await bundlesRepo.setBundleItems(bundleListingId, [childListingId]);
      await bundlesRepo.setBundleItems(bundleListingId, [anotherChildId]);

      const items = await db
        .selectFrom("bundle_items")
        .selectAll()
        .where("bundle_listing_id", "=", bundleListingId)
        .execute();

      expect(items).toHaveLength(1);
      expect(items[0]!.child_listing_id).toBe(anotherChildId);
    });
  });

  describe("hasBundlePurchaseForChild", () => {
    it("returns true when the buyer has a paid order for the bundle containing the child", async () => {
      await createBundleOrder(db, "paid", buyerUserId, bundleListingId, sellerUserId, childListingId);

      const hasAccess = await bundlesRepo.hasBundlePurchaseForChild(buyerUserId, childListingId);
      expect(hasAccess).toBe(true);
    });

    it("returns false when the user has NOT purchased the bundle", async () => {
      await createBundleOrder(db, "paid", buyerUserId, bundleListingId, sellerUserId, childListingId);

      const hasAccess = await bundlesRepo.hasBundlePurchaseForChild(nonBuyerUserId, childListingId);
      expect(hasAccess).toBe(false);
    });

    it("returns false when the order exists but is only pending (not paid)", async () => {
      await createBundleOrder(db, "pending", buyerUserId, bundleListingId, sellerUserId, childListingId);

      const hasAccess = await bundlesRepo.hasBundlePurchaseForChild(buyerUserId, childListingId);
      expect(hasAccess).toBe(false);
    });
  });

  describe("getBundleChildren", () => {
    it("returns child listings ordered by position", async () => {
      const child2Id = await createListing(db, sellerUserId, "Muzică Nuntă", 40);

      await bundlesRepo.setBundleItems(bundleListingId, [childListingId, child2Id]);

      const children = await bundlesRepo.getBundleChildren(bundleListingId);
      expect(children).toHaveLength(2);
      expect(children[0]!.id).toBe(childListingId);
      expect(children[1]!.id).toBe(child2Id);
    });

    it("returns empty array for a listing with no children", async () => {
      const children = await bundlesRepo.getBundleChildren(bundleListingId);
      expect(children).toHaveLength(0);
    });
  });
});

describe("the bundle items' schema", () => {
  it("answers a repeated listing 422 with its message, before it asks for a session (validation runs first)", async () => {
    const t = await startTestApp();
    for (const headers of [{}, t.bearer("someone")]) {
      const res = await t.app.inject({
        method: "POST",
        url: "/listings/any/bundle-items",
        headers,
        payload: { child_listing_ids: ["a", "a"] },
      });
      expect([res.statusCode, res.json()]).toEqual([422, { error: "Un anunț apare de două ori în pachet" }]);
    }
    for (const child_listing_ids of [["a"], []]) {
      const signedOut = await t.app.inject({
        method: "POST",
        url: "/listings/any/bundle-items",
        payload: { child_listing_ids },
      });
      expect(signedOut.statusCode).toBe(401);
    }
    await t.app.close();
  });
});

describe("saving a bundle", () => {
  let t: Awaited<ReturnType<typeof startTestApp>>;

  beforeEach(async () => {
    t = await startTestApp();
    await t.ctx.db
      .insertInto("users")
      .values(
        ["seller", "stranger", "buyer", "second"].map((id) => ({
          id,
          email: `${id}@test.ro`,
          password_hash: "x",
          email_verified: 1,
        })),
      )
      .execute();
    await listing("pack", "seller");
    await listing("a", "seller");
    await listing("b", "seller");
    await listing("c", "seller");
    await listing("theirs", "stranger");
  });

  afterEach(async () => {
    await t.app.close();
  });

  /** A paid listing with one file, whose content is the listing's id. */
  async function listing(id: string, userId: string) {
    await t.ctx.db
      .insertInto("listings")
      .values({
        id,
        user_id: userId,
        title: `Anunț ${id}`,
        description: "O descriere destul de lungă",
        price_ron: 30,
        category: "grafica",
        expires_at: new Date(Date.now() + 86400_000).toISOString(),
        active: 1,
      })
      .execute();
    const key = `listings/${id}/assets/file.zip`;
    await t.ctx.db
      .insertInto("listing_assets")
      .values({
        id: `file-${id}`,
        listing_id: id,
        s3_key: key,
        original_filename: "file.zip",
        content_type: "application/zip",
        file_size_bytes: id.length,
        position: 0,
      })
      .execute();
    mkdirSync(path.join(t.config.assetsDir, "listings", id, "assets"), { recursive: true });
    writeFileSync(path.join(t.config.assetsDir, key), id);
  }

  async function save(bundle: string, child_listing_ids: string[]): Promise<[number, { error?: string }]> {
    const res = await t.app.inject({
      method: "POST",
      url: `/listings/${bundle}/bundle-items`,
      headers: t.bearer("seller"),
      payload: { child_listing_ids },
    });
    return [res.statusCode, res.json()];
  }

  async function shown(bundle: string): Promise<{ isBundle: boolean; children: string[] }> {
    const detail = await t.app.inject({ method: "GET", url: `/listings/${bundle}` });
    const children = await t.app.inject({ method: "GET", url: `/listings/${bundle}/bundle-items` });
    return {
      isBundle: detail.json<{ is_bundle: boolean }>().is_bundle,
      children: children.json<{ id: string }[]>().map((child) => child.id),
    };
  }

  async function pressBuy(id: string, who = "buyer"): Promise<string> {
    const headers = t.bearer(who);
    const created = await t.app.inject({ method: "POST", url: "/orders", headers, payload: { listing_id: id } });
    expect(created.statusCode).toBe(201);
    return created.json<{ order: { id: string } }>().order.id;
  }

  async function pay(orderId: string, who = "buyer") {
    const url = `/orders/${orderId}/mark-paid`;
    expect((await t.app.inject({ method: "POST", url, headers: t.bearer(who) })).statusCode).toBe(200);
  }

  async function buy(id: string, who = "buyer") {
    await pay(await pressBuy(id, who), who);
  }

  async function download(id: string, who = "buyer"): Promise<[number, string]> {
    const url = `/listings/${id}/assets/file-${id}/download`;
    const res = await t.app.inject({ method: "GET", url, headers: t.bearer(who) });
    return [res.statusCode, res.body];
  }

  /** The listings among a, b and c whose file the buyer gets. */
  async function has(who = "buyer"): Promise<string[]> {
    const got = [];
    for (const id of ["a", "b", "c"]) if ((await download(id, who))[0] === 200) got.push(id);
    return got;
  }

  const remove = (id: string) =>
    t.app.inject({ method: "DELETE", url: `/listings/${id}`, headers: t.bearer("seller") });

  /** What is left of a listing: its row, a row marked deleted, or nothing. */
  async function rowOf(id: string): Promise<"shown" | "hidden" | "gone"> {
    const row = await t.ctx.db.selectFrom("listings").select("deleted_at").where("id", "=", id).executeTakeFirst();
    return row === undefined ? "gone" : row.deleted_at === null ? "shown" : "hidden";
  }

  /** A row written straight into the database. */
  async function storedRow(bundle: string, child: string, position: number, is_bundle = 1) {
    await t.ctx.db.updateTable("listings").set({ is_bundle }).where("id", "=", bundle).execute();
    await t.ctx.db
      .insertInto("bundle_items")
      .values({ bundle_listing_id: bundle, child_listing_id: child, position })
      .execute();
  }

  it("answers another seller's listing as it answers an unknown one, and saves nothing", async () => {
    await save("pack", ["a"]);

    expect(await save("pack", ["a", "nobody"])).toEqual([
      422,
      { error: "Anunțul copil cu ID-ul 'nobody' nu a fost găsit" },
    ]);
    expect(await save("pack", ["a", "theirs"])).toEqual([
      422,
      { error: "Anunțul copil cu ID-ul 'theirs' nu a fost găsit" },
    ]);
    expect(await shown("pack")).toEqual({ isBundle: true, children: ["a"] });
  });

  it("turns the bundle off on an empty list, and forgets its listings, sold or not", async () => {
    await save("pack", ["a", "b"]);

    expect(await save("pack", [])).toEqual([200, { bundle_listing_id: "pack", child_listing_ids: [] }]);
    expect(await shown("pack")).toEqual({ isBundle: false, children: [] });

    await save("pack", ["a", "b"]);
    await buy("pack");
    expect((await save("pack", []))[0]).toBe(200);
    expect(await shown("pack")).toEqual({ isBundle: false, children: [] });
  });

  it("refuses a listing named twice, and the bundle keeps what it had", async () => {
    await save("pack", ["a", "b"]);

    expect(await save("pack", ["c", "c"])).toEqual([422, { error: "Un anunț apare de două ori în pachet" }]);
    expect(await shown("pack")).toEqual({ isBundle: true, children: ["a", "b"] });
  });

  it("leaves the buyer every file after a listing is taken out and after the bundle is turned off", async () => {
    await save("pack", ["a", "b"]);
    await buy("pack");

    expect((await save("pack", ["a"]))[0]).toBe(200);
    expect(await shown("pack")).toEqual({ isBundle: true, children: ["a"] });
    expect(await download("b")).toEqual([200, "b"]);
    expect((await save("pack", []))[0]).toBe(200);
    expect((await shown("pack")).isBundle).toBe(false);
    expect([await download("a"), await download("b")]).toEqual([
      [200, "a"],
      [200, "b"],
    ]);
  });

  it("takes one more listing after a payment for the buyers to come, and the first one keeps what the seller deleted since", async () => {
    await save("pack", ["a", "b"]);
    await buy("pack");
    await t.app.inject({ method: "DELETE", url: "/listings/a", headers: t.bearer("seller") });

    expect((await save("pack", ["c", "b"]))[0]).toBe(200);
    expect(await shown("pack")).toEqual({ isBundle: true, children: ["c", "b"] });
    expect([await download("a"), await download("b"), await download("c")]).toEqual([
      [200, "a"],
      [200, "b"],
      [403, expect.any(String)],
    ]);
  });

  it("opens only the seller's own listings, whatever rows the database holds", async () => {
    await storedRow("pack", "a", 0);
    await storedRow("pack", "theirs", 1);
    await buy("pack");

    expect(await download("a")).toEqual([200, "a"]);
    expect((await download("theirs"))[0]).toBe(403);
    expect((await shown("pack")).children).toEqual(["a"]);
    expect((await save("pack", ["a", "b"]))[0]).toBe(200);
  });

  it("refuses a bundle inside a bundle, from either side", async () => {
    await save("a", ["b"]);
    expect(await save("pack", ["c", "a"])).toEqual([
      422,
      { error: "Un pachet nu poate conține alt pachet: „Anunț a”" },
    ]);

    await save("pack", ["c"]);
    expect(await save("c", ["b"])).toEqual([
      422,
      { error: "Anunțul face parte din pachetul „Anunț pack”, deci nu poate fi și el pachet" },
    ]);
    expect([(await shown("pack")).children, (await shown("c")).isBundle]).toEqual([["c"], false]);
  });

  it("sells a listing that is no bundle any more by itself, and the bundle's buyers keep theirs", async () => {
    await save("pack", ["a", "b"]);
    await buy("pack");
    expect((await save("pack", []))[0]).toBe(200);

    await buy("pack", "second");

    expect(await download("pack", "second")).toEqual([200, "pack"]);
    expect([await has("buyer"), await has("second")]).toEqual([["a", "b"], []]);
  });

  it("sells a listing that is no bundle by itself, whatever rows the database holds", async () => {
    await storedRow("pack", "a", 0, 0);

    await buy("pack");

    expect([(await download("pack"))[0], await has()]).toEqual([200, []]);
  });

  it("gives a buyer who pays later the listings of the moment they pressed Buy", async () => {
    await save("pack", ["a", "b"]);
    const orderId = await pressBuy("pack");
    expect((await save("pack", ["a"]))[0]).toBe(200);
    expect(await has()).toEqual([]);

    await pay(orderId);

    expect(await has()).toEqual(["a", "b"]);
  });

  it("adds what the bundle holds now when Buy is pressed again on a waiting order, and takes nothing away", async () => {
    await save("pack", ["a", "b"]);
    const orderId = await pressBuy("pack");
    await save("pack", ["c", "b"]);
    expect(await pressBuy("pack")).toBe(orderId);

    await pay(orderId);

    expect(await has()).toEqual(["a", "b", "c"]);
    const list = await t.app.inject({ method: "GET", url: "/orders", headers: t.bearer("buyer") });
    const [order] = list.json<{ children: { listing_id: string }[] }[]>();
    expect(order?.children.map((child) => child.listing_id)).toEqual(["a", "b", "c"]);
  });

  it("leaves a paid order as it is when the seller changes the bundle, and sells the new list to the next buyer", async () => {
    await save("pack", ["a", "b"]);
    await buy("pack");

    expect((await save("pack", ["b", "c"]))[0]).toBe(200);
    expect(await shown("pack")).toEqual({ isBundle: true, children: ["b", "c"] });
    await buy("pack", "second");

    expect([await has("buyer"), await has("second")]).toEqual([
      ["a", "b"],
      ["b", "c"],
    ]);
  });

  it("hides a listing that is in an order when its seller deletes it, paid or waiting, in the bundle or not", async () => {
    await save("pack", ["a", "b"]);
    await buy("pack");
    await save("pack", ["c"]);
    await pressBuy("pack", "second");
    await save("pack", []);

    for (const id of ["a", "b", "c"]) expect((await remove(id)).statusCode).toBe(200);

    expect([await rowOf("a"), await rowOf("b"), await rowOf("c")]).toEqual(["hidden", "hidden", "hidden"]);
    expect(await has()).toEqual(["a", "b"]);
  });

  it("deletes a listing for good when it joined the bundle after the only order", async () => {
    await save("pack", ["a"]);
    await buy("pack");
    await save("pack", ["a", "c"]);

    expect((await remove("c")).statusCode).toBe(200);

    expect([await rowOf("c"), (await shown("pack")).children]).toEqual(["gone", ["a"]]);
  });

  it("sells no listing the seller has deleted, though the bundle still names it", async () => {
    await save("pack", ["a", "b"]);
    await buy("pack");
    await remove("a");

    await buy("pack", "second");

    expect([await has("buyer"), await has("second")]).toEqual([["a", "b"], ["b"]]);
  });

  it("keeps the last file of a listing that is in an order and no longer in the bundle", async () => {
    await save("pack", ["a", "b"]);
    const orderId = await pressBuy("pack");
    expect((await save("pack", ["b"]))[0]).toBe(200);
    await t.app.inject({ method: "POST", url: "/listings/a/deactivate", headers: t.bearer("seller") });

    const refused = await t.app.inject({
      method: "DELETE",
      url: "/listings/a/assets/file-a",
      headers: t.bearer("seller"),
    });

    expect(refused.statusCode).toBe(422);
    await pay(orderId);
    expect(await download("a")).toEqual([200, "a"]);
  });

  it("keeps the old list whole when the database refuses a row of the new one", async () => {
    await save("pack", ["a", "b"]);
    await sql`create trigger refuse_c before insert on bundle_items when new.child_listing_id = 'c'
      begin select raise(abort, 'refused'); end`.execute(t.ctx.db);

    expect((await save("pack", ["c"]))[0]).toBe(500);
    expect(await shown("pack")).toEqual({ isBundle: true, children: ["a", "b"] });
  });
});
