import { describe, it, expect, beforeEach, afterEach } from "vitest";
import Database from "better-sqlite3";
import { Kysely, SqliteDialect } from "kysely";
import type { Database as DbSchema } from "./schema.js";
import { ListingsRepository } from "./listings-store.js";
import { startTestApp } from "../testing/test-app.js";

function createInMemoryDb(): Kysely<DbSchema> {
  const sqlite = new Database(":memory:");

  sqlite.exec(`
    CREATE TABLE users (
      id            TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
      email         TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      display_name  TEXT,
      avatar_url    TEXT,
      phone         TEXT,
      phone_verified  INTEGER NOT NULL DEFAULT 0,
      email_verified  INTEGER NOT NULL DEFAULT 0,
      created_at    TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at    TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE listings (
      id            TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
      user_id       TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      title         TEXT NOT NULL,
      description   TEXT NOT NULL,
      price_ron     INTEGER,
      is_negotiable INTEGER NOT NULL DEFAULT 0,
      category      TEXT NOT NULL,
      city          TEXT NOT NULL DEFAULT '',
      active        INTEGER NOT NULL DEFAULT 1,
      view_count    INTEGER NOT NULL DEFAULT 0,
      expires_at    TEXT NOT NULL,
      created_at    TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at    TEXT NOT NULL DEFAULT (datetime('now')),
      asset_type    TEXT NOT NULL DEFAULT 'file',
      file_format   TEXT,
      file_size_bytes INTEGER,
      license_type  TEXT NOT NULL DEFAULT 'personal',
      download_count INTEGER NOT NULL DEFAULT 0,
      deleted_at    TEXT
    );
  `);

  return new Kysely<DbSchema>({
    dialect: new SqliteDialect({ database: sqlite }),
  });
}

describe("ListingsRepository.getTotalDownloadsForUser", () => {
  let db: Kysely<DbSchema>;
  let repo: ListingsRepository;
  const userId = "user-test-001";
  const otherId = "user-test-002";

  const futureExpiry = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();
  const pastExpiry = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();

  beforeEach(async () => {
    db = createInMemoryDb();
    repo = new ListingsRepository(db);

    await db
      .insertInto("users")
      .values([
        { id: userId, email: "a@test.com", password_hash: "x" },
        { id: otherId, email: "b@test.com", password_hash: "x" },
      ])
      .execute();
  });

  afterEach(async () => {
    await db.destroy();
  });

  it("returns 0 when user has no listings", async () => {
    const total = await repo.getTotalDownloadsForUser(userId);
    expect(total).toBe(0);
  });

  it("sums download_count for active non-expired listings", async () => {
    await db
      .insertInto("listings")
      .values([
        {
          id: "l1",
          user_id: userId,
          title: "A",
          description: "desc",
          category: "software",
          expires_at: futureExpiry,
          active: 1,
          download_count: 10,
        },
        {
          id: "l2",
          user_id: userId,
          title: "B",
          description: "desc",
          category: "audio",
          expires_at: futureExpiry,
          active: 1,
          download_count: 5,
        },
      ])
      .execute();

    const total = await repo.getTotalDownloadsForUser(userId);
    expect(total).toBe(15);
  });

  it("excludes inactive listings", async () => {
    await db
      .insertInto("listings")
      .values([
        {
          id: "l1",
          user_id: userId,
          title: "A",
          description: "desc",
          category: "software",
          expires_at: futureExpiry,
          active: 1,
          download_count: 10,
        },
        {
          id: "l2",
          user_id: userId,
          title: "B",
          description: "desc",
          category: "audio",
          expires_at: futureExpiry,
          active: 0,
          download_count: 99,
        },
      ])
      .execute();

    const total = await repo.getTotalDownloadsForUser(userId);
    expect(total).toBe(10);
  });

  it("excludes expired listings", async () => {
    await db
      .insertInto("listings")
      .values([
        {
          id: "l1",
          user_id: userId,
          title: "A",
          description: "desc",
          category: "software",
          expires_at: futureExpiry,
          active: 1,
          download_count: 7,
        },
        {
          id: "l2",
          user_id: userId,
          title: "B",
          description: "desc",
          category: "audio",
          expires_at: pastExpiry,
          active: 1,
          download_count: 50,
        },
      ])
      .execute();

    const total = await repo.getTotalDownloadsForUser(userId);
    expect(total).toBe(7);
  });

  it("does not include downloads from another user's listings", async () => {
    await db
      .insertInto("listings")
      .values([
        {
          id: "l1",
          user_id: userId,
          title: "A",
          description: "desc",
          category: "software",
          expires_at: futureExpiry,
          active: 1,
          download_count: 3,
        },
        {
          id: "l2",
          user_id: otherId,
          title: "B",
          description: "desc",
          category: "audio",
          expires_at: futureExpiry,
          active: 1,
          download_count: 100,
        },
      ])
      .execute();

    const total = await repo.getTotalDownloadsForUser(userId);
    expect(total).toBe(3);
  });
});

describe("ListingsRepository.listByOwner", () => {
  let db: Kysely<DbSchema>;
  let repo: ListingsRepository;
  const me = "owner-1";
  const other = "owner-2";
  const future = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();
  const past = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();

  beforeEach(async () => {
    db = createInMemoryDb();
    repo = new ListingsRepository(db);
    await db
      .insertInto("users")
      .values([
        { id: me, email: "me@test.com", password_hash: "x" },
        { id: other, email: "other@test.com", password_hash: "x" },
      ])
      .execute();
    await db
      .insertInto("listings")
      .values([
        {
          id: "live",
          user_id: me,
          title: "Live",
          description: "d",
          category: "software",
          expires_at: future,
          active: 1,
          download_count: 0,
        },
        {
          id: "off",
          user_id: me,
          title: "Off",
          description: "d",
          category: "audio",
          expires_at: future,
          active: 0,
          download_count: 0,
        },
        {
          id: "old",
          user_id: me,
          title: "Old",
          description: "d",
          category: "audio",
          expires_at: past,
          active: 1,
          download_count: 0,
        },
        {
          id: "theirs",
          user_id: other,
          title: "Theirs",
          description: "d",
          category: "audio",
          expires_at: future,
          active: 1,
          download_count: 0,
        },
      ])
      .execute();
  });

  afterEach(async () => {
    await db.destroy();
  });

  const ids = (r: { listings: { id: string }[] }) => r.listings.map((l) => l.id).sort();

  it("lists only the owner's listings, all of them with no filter", async () => {
    const r = await repo.listByOwner(me, {});
    expect(ids(r)).toEqual(["live", "off", "old"]);
    expect(r.total).toBe(3);
  });

  it("splits them into live, switched off and expired", async () => {
    expect(ids(await repo.listByOwner(me, { active: true }))).toEqual(["live"]);
    expect(ids(await repo.listByOwner(me, { active: false }))).toEqual(["off"]);
    expect(ids(await repo.listByOwner(me, { expired: true }))).toEqual(["old"]);
  });

  it("pages, with the total of the whole filter", async () => {
    const r = await repo.listByOwner(me, {}, 2, 2);
    expect(r.listings).toHaveLength(1);
    expect(r.total).toBe(3);
  });
});

describe("a listing's last day", () => {
  // The routes and the seeds store expiry in two forms: ISO, and the text of SQLite's datetime().
  const forms = [
    ["ISO", (msAway: number) => new Date(Date.now() + msAway).toISOString()],
    ["SQLite", (msAway: number) => new Date(Date.now() + msAway).toISOString().slice(0, 19).replace("T", " ")],
  ] as const;
  const HOUR = 3_600_000;

  let t: Awaited<ReturnType<typeof startTestApp>>;
  afterEach(async () => {
    await t?.app.close();
  });

  async function seeded(listings: { id: string; expires_at: string }[]) {
    t = await startTestApp();
    await t.ctx.db
      .insertInto("users")
      .values({ id: "seller", email: "seller@test.ro", password_hash: "x", email_verified: 1 })
      .execute();
    for (const listing of listings) {
      await t.ctx.db
        .insertInto("listings")
        .values({
          ...listing,
          user_id: "seller",
          title: `Font ${listing.id}`,
          description: "O descriere destul de lungă",
          category: "fonturi",
          active: 1,
          download_count: listing.id === "live" ? 3 : 100,
        })
        .execute();
    }
  }

  async function get<T>(url: string, signedIn = false): Promise<T> {
    const headers = signedIn ? t.bearer("seller") : {};
    const res = await t.app.inject({ method: "GET", url, headers });
    expect(res.statusCode, url).toBe(200);
    return res.json<T>();
  }

  type Card = { id: string };
  const ids = (cards: Card[]) => cards.map((card) => card.id).sort();

  it.each(forms)("is over at its hour, in every list (%s)", async (_, at) => {
    await seeded([
      { id: "gone", expires_at: at(-HOUR) },
      { id: "live", expires_at: at(HOUR) },
      { id: "other", expires_at: at(48 * HOUR) },
    ]);

    for (const url of ["/listings", "/listings?q=Font", "/listings?user_id=seller"]) {
      const page = await get<{ listings: Card[]; total_count: number }>(url);
      expect([ids(page.listings), page.total_count], url).toEqual([["live", "other"], 2]);
    }
    expect(ids(await get<Card[]>("/listings/featured"))).toEqual(["live", "other"]);
    expect(ids(await get<Card[]>("/listings/other/related"))).toEqual(["live"]);
    expect(ids(await get<Card[]>("/users/seller/listings"))).toEqual(["live", "other"]);
    const profile = await get<{ active_listings_count: number; total_downloads: number }>("/users/seller");
    expect([profile.active_listings_count, profile.total_downloads]).toEqual([2, 103]);
    const detail = await get<{ seller: { active_listings_count: number; total_downloads: number } }>("/listings/other");
    expect([detail.seller.active_listings_count, detail.seller.total_downloads]).toEqual([2, 103]);

    const mine = await get<{ listings: Card[] }>("/me/listings?active=true", true);
    expect(ids(mine.listings)).toEqual(["live", "other"]);
    const expired = await get<{ listings: Card[] }>("/me/listings?expired=true", true);
    expect(ids(expired.listings)).toEqual(["gone"]);
  });

  it.each(forms)("is reminded about inside its window, not after it (%s)", async (_, at) => {
    await seeded([
      { id: "gone", expires_at: at(-HOUR) },
      { id: "soon", expires_at: at(23 * HOUR) },
      { id: "days", expires_at: at(71 * HOUR) },
      { id: "far", expires_at: at(73 * HOUR) },
    ]);

    const due = await new ListingsRepository(t.ctx.db).getDueExpiryReminders();

    expect(due.map((row) => `${row.reminder_type} ${row.listing_id}`).sort()).toEqual([
      "3zile days",
      "3zile soon",
      "azi soon",
    ]);
  });
});
