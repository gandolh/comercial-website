import { describe, it, expect, afterEach } from "vitest";
import Database from "better-sqlite3";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { loadDevMockConfig, loadDevSeedConfig, ConfigError } from "./config.js";
import { seedDevMock } from "./seed-dev-mock.js";
import { startTestApp } from "./testing/test-app.js";

type TestApp = Awaited<ReturnType<typeof startTestApp>>;

const seedDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../seed/dev");
const CATEGORIES = [
  "grafica",
  "sabloane",
  "software",
  "cod-sursa",
  "audio",
  "video",
  "ebook",
  "fonturi",
  "documente",
  "3d",
  "mestesugart",
  "invitatii",
  "diverse",
];
const DEMO = "00000000000000000000000000000001";

describe("seed:dev mock data", () => {
  let t: TestApp;
  afterEach(async () => {
    await t?.app.close();
  });

  async function seeded(password?: string) {
    t = await startTestApp();
    const db = new Database(t.config.databasePath);
    for (const f of readdirSync(seedDir)
      .filter((x) => x.endsWith(".sql"))
      .sort())
      db.exec(readFileSync(path.join(seedDir, f), "utf8"));
    const dirs = { uploadsDir: t.config.uploadsDir, assetsDir: t.config.assetsDir, password };
    await seedDevMock(db, dirs);
    return { db, dirs };
  }

  function counts(db: Database.Database) {
    return db
      .prepare(
        `SELECT (SELECT count(*) FROM users) AS users, (SELECT count(*) FROM listings) AS listings,
          (SELECT count(*) FROM listing_images) AS images, (SELECT count(*) FROM listing_assets) AS assets,
          (SELECT count(*) FROM orders) AS orders, (SELECT count(*) FROM reviews) AS reviews,
          (SELECT count(*) FROM conversations) AS conversations, (SELECT count(*) FROM messages) AS messages,
          (SELECT count(*) FROM favorites) AS favorites, (SELECT count(*) FROM bundle_items) AS bundle_items`,
      )
      .get();
  }

  it("gives every category at least three active listings and six accounts", async () => {
    const { db } = await seeded();
    for (const slug of CATEGORIES) {
      const n = db
        .prepare(
          "SELECT count(*) AS n FROM listings WHERE category = ? AND active = 1 AND expires_at > datetime('now')",
        )
        .get(slug) as { n: number };
      expect(n.n, slug).toBeGreaterThanOrEqual(3);
    }
    expect((db.prepare("SELECT count(*) AS n FROM users").get() as { n: number }).n).toBe(6);
    expect(db.prepare("SELECT count(*) AS n FROM listings WHERE price_ron IS NULL").get()).not.toEqual({ n: 0 });
    expect(db.prepare("SELECT count(*) AS n FROM listings WHERE is_bundle = 1").get()).toEqual({ n: 1 });
  });

  it("fills the demo account's orders, review, conversation, favorites and earnings", async () => {
    const { db } = await seeded();
    const one = (sql: string) =>
      (db.prepare(sql).get(...Array(sql.split("?").length - 1).fill(DEMO)) as { n: number }).n;
    expect(one("SELECT count(*) AS n FROM orders WHERE buyer_user_id = ? AND status = 'paid'")).toBe(6);
    expect(one("SELECT count(*) AS n FROM reviews WHERE buyer_user_id = ?")).toBe(4);
    expect(one("SELECT count(*) AS n FROM conversations WHERE buyer_id = ? OR seller_id = ?")).toBe(3);
    expect(one("SELECT count(*) AS n FROM favorites WHERE user_id = ?")).toBeGreaterThanOrEqual(5);
    expect(one("SELECT count(*) AS n FROM orders WHERE seller_user_id = ?")).toBeGreaterThanOrEqual(3);
    const orders = await t.app.inject({ method: "GET", url: "/orders", headers: t.bearer(DEMO) });
    expect(orders.statusCode).toBe(200);
  });

  it("writes a picture and a file for every row, and a rerun changes nothing", async () => {
    const { db, dirs } = await seeded();
    const before = counts(db);
    for (const row of db.prepare("SELECT s3_key FROM listing_images").all() as { s3_key: string }[])
      expect(existsSync(path.join(dirs.uploadsDir, row.s3_key)), row.s3_key).toBe(true);
    for (const row of db.prepare("SELECT s3_key FROM listing_assets").all() as { s3_key: string }[])
      expect(existsSync(path.join(dirs.assetsDir, row.s3_key)), row.s3_key).toBe(true);
    await seedDevMock(db, dirs);
    expect(counts(db)).toEqual(before);
  });

  it("sets one sign-in password for the dev accounts only when asked", async () => {
    const { db } = await seeded("a-scratch-password-1");
    const login = (email: string) =>
      t.app.inject({ method: "POST", url: "/auth/login", payload: { email, password: "a-scratch-password-1" } });
    expect((await login("demo@example.com")).statusCode).toBe(200);
    expect((await login("elena.marinescu@example.com")).statusCode).toBe(200);
    expect(
      db.prepare("SELECT count(DISTINCT password_hash) AS n FROM users WHERE email LIKE '%@example.com'").get(),
    ).toEqual({ n: 1 });
  });
});

describe("the dev mock settings", () => {
  it("still refuses outside development, and reads the e2e password", () => {
    expect(() => loadDevMockConfig({})).toThrow(ConfigError);
    expect(() => loadDevSeedConfig({ NODE_ENV: "production" })).toThrow(ConfigError);
    expect(loadDevMockConfig({ NODE_ENV: "development", PIATARO_E2E_PASSWORD: "pw" }).password).toBe("pw");
    expect(loadDevMockConfig({ NODE_ENV: "development" }).password).toBeUndefined();
  });
});
