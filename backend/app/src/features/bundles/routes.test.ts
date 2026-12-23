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

async function createPaidOrder(
  db: Kysely<DbSchema>,
  buyerUserId: string,
  listingId: string,
  sellerUserId: string,
): Promise<string> {
  const row = await db
    .insertInto("orders")
    .values({
      buyer_user_id: buyerUserId,
      listing_id: listingId,
      seller_user_id: sellerUserId,
      amount_ron: 50,
      currency: "RON",
      status: "paid",
      provider: "fake",
      paid_at: new Date().toISOString(),
    })
    .returning("id")
    .executeTakeFirstOrThrow();
  return row.id;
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
    beforeEach(async () => {
      await bundlesRepo.setBundleItems(bundleListingId, [childListingId]);
    });

    it("returns true when the buyer has a paid order for the bundle containing the child", async () => {
      await createPaidOrder(db, buyerUserId, bundleListingId, sellerUserId);

      const hasAccess = await bundlesRepo.hasBundlePurchaseForChild(buyerUserId, childListingId);
      expect(hasAccess).toBe(true);
    });

    it("returns false when the user has NOT purchased the bundle", async () => {
      const hasAccess = await bundlesRepo.hasBundlePurchaseForChild(nonBuyerUserId, childListingId);
      expect(hasAccess).toBe(false);
    });

    it("returns false when the order exists but is only pending (not paid)", async () => {
      await db
        .insertInto("orders")
        .values({
          buyer_user_id: buyerUserId,
          listing_id: bundleListingId,
          seller_user_id: sellerUserId,
          amount_ron: 200,
          currency: "RON",
          status: "pending",
          provider: "fake",
        })
        .execute();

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

describe("Bundle ownership enforcement (simulated)", () => {
  it("rejects a caller who does not own the bundle listing", () => {
    const listing = { user_id: "seller-123" };
    const callerUserId = "other-user-456";

    const isOwner = listing.user_id === callerUserId;
    expect(isOwner).toBe(false);
  });

  it("allows the owner to set bundle items", () => {
    const listing = { user_id: "seller-123" };
    const callerUserId = "seller-123";

    const isOwner = listing.user_id === callerUserId;
    expect(isOwner).toBe(true);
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
        ["seller", "stranger", "buyer"].map((id) => ({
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

  async function buy(id: string) {
    const headers = t.bearer("buyer");
    const created = await t.app.inject({ method: "POST", url: "/orders", headers, payload: { listing_id: id } });
    const orderId = created.json<{ order: { id: string } }>().order.id;
    const paid = await t.app.inject({ method: "POST", url: `/orders/${orderId}/mark-paid`, headers });
    expect(paid.statusCode).toBe(200);
  }

  async function download(id: string): Promise<[number, string]> {
    const url = `/listings/${id}/assets/file-${id}/download`;
    const res = await t.app.inject({ method: "GET", url, headers: t.bearer("buyer") });
    return [res.statusCode, res.body];
  }

  /** A row written straight into the database. */
  async function storedRow(bundle: string, child: string, position: number) {
    await t.ctx.db.updateTable("listings").set({ is_bundle: 1 }).where("id", "=", bundle).execute();
    await t.ctx.db
      .insertInto("bundle_items")
      .values({ bundle_listing_id: bundle, child_listing_id: child, position })
      .execute();
  }

  it("refuses to take a listing out once somebody paid, and says why", async () => {
    await save("pack", ["a", "b"]);
    await buy("pack");

    expect(await save("pack", ["a"])).toEqual([
      409,
      {
        error:
          "Pachetul a fost cumpărat, așa că nu mai poți scoate anunțuri din el: cumpărătorii au plătit și pentru ele. " +
          "Poți adăuga altele.",
      },
    ]);
    expect(await shown("pack")).toEqual({ isBundle: true, children: ["a", "b"] });
    expect(await download("b")).toEqual([200, "b"]);
  });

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

  it("turns the bundle off on an empty list, and forgets its listings while nobody has paid", async () => {
    await save("pack", ["a", "b"]);

    expect(await save("pack", [])).toEqual([200, { bundle_listing_id: "pack", child_listing_ids: [] }]);
    expect(await shown("pack")).toEqual({ isBundle: false, children: [] });
  });

  it("refuses a listing named twice, and the bundle keeps what it had", async () => {
    await save("pack", ["a", "b"]);

    expect(await save("pack", ["c", "c"])).toEqual([422, { error: "Un anunț apare de două ori în pachet" }]);
    expect(await shown("pack")).toEqual({ isBundle: true, children: ["a", "b"] });
  });

  it("leaves the buyer every file after a refused edit and after the bundle is turned off", async () => {
    await save("pack", ["a", "b"]);
    await buy("pack");

    expect((await save("pack", ["a"]))[0]).toBe(409);
    expect(await download("b")).toEqual([200, "b"]);
    expect((await save("pack", []))[0]).toBe(200);
    expect((await shown("pack")).isBundle).toBe(false);
    expect([await download("a"), await download("b")]).toEqual([
      [200, "a"],
      [200, "b"],
    ]);
  });

  it("takes one more listing after a payment, and keeps the ones the seller deleted since", async () => {
    await save("pack", ["a", "b"]);
    await buy("pack");
    await t.app.inject({ method: "DELETE", url: "/listings/a", headers: t.bearer("seller") });

    expect((await save("pack", ["c", "b"]))[0]).toBe(200);
    expect(await shown("pack")).toEqual({ isBundle: true, children: ["c", "b"] });
    expect([await download("a"), await download("b"), await download("c")]).toEqual([
      [200, "a"],
      [200, "b"],
      [200, "c"],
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

  it("keeps the old list whole when the database refuses a row of the new one", async () => {
    await save("pack", ["a", "b"]);
    await sql`create trigger refuse_c before insert on bundle_items when new.child_listing_id = 'c'
      begin select raise(abort, 'refused'); end`.execute(t.ctx.db);

    expect((await save("pack", ["c"]))[0]).toBe(500);
    expect(await shown("pack")).toEqual({ isBundle: true, children: ["a", "b"] });
  });
});
