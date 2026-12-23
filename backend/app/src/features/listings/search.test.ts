import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { startTestApp } from "../../testing/test-app.js";

type TestApp = Awaited<ReturnType<typeof startTestApp>>;

const HOUR = 3600_000;
const sqliteTime = (hoursAgo: number) =>
  new Date(Date.now() - hoursAgo * HOUR).toISOString().replace("T", " ").slice(0, 19);

// a: paid ZIP, an hour old, verified seller. b: cheaper PDF, three days old, unverified. c: free PSD, a month old,
// verified. The sellers joined before any of them, so a card showing the seller's date is caught.
const LISTINGS = [
  { id: "a", user_id: "sigur", format: "zip", license: "personal", price: 100, created_at: sqliteTime(1) },
  { id: "b", user_id: "nou", format: "pdf", license: "commercial", price: 30, created_at: sqliteTime(72) },
  { id: "c", user_id: "sigur", format: "PSD", license: "extended", price: null, created_at: sqliteTime(720) },
];

let t: TestApp;

beforeAll(async () => {
  t = await startTestApp();
  for (const [id, verified] of [
    ["sigur", 1],
    ["nou", 0],
  ] as const) {
    await t.ctx.db
      .insertInto("users")
      .values({
        id,
        email: `${id}@test.ro`,
        password_hash: "x",
        phone_verified: verified,
        created_at: sqliteTime(9000),
      })
      .execute();
  }
  for (const l of LISTINGS) {
    await t.ctx.db
      .insertInto("listings")
      .values({
        id: l.id,
        user_id: l.user_id,
        title: `Fontul ${l.id}`,
        description: "Un anunț de test pentru căutare",
        category: "grafica",
        price_ron: l.price,
        file_format: l.format,
        license_type: l.license,
        created_at: l.created_at,
        expires_at: new Date(Date.now() + 24 * HOUR).toISOString(),
      })
      .execute();
  }
});

afterAll(async () => {
  await t.app.close();
});

async function search(query: string) {
  const res = await t.app.inject({ method: "GET", url: `/listings?${query}` });
  expect(res.statusCode).toBe(200);
  return res.json<{ listings: { id: string; posted_at: string }[]; total_count: number }>();
}

/** The ids as answered (sorted unless the query orders them), the count, and each card's own date. */
async function answerTo(query: string) {
  const body = await search(query);
  const ids = body.listings.map((l) => l.id);
  return {
    ids: /sort=(noi|pret)/.test(query) ? ids : ids.sort(),
    total: body.total_count,
    posted: body.listings.map((l) => [l.id, l.posted_at]).sort(),
  };
}

function exactly(query: string, ids: string[]) {
  return {
    ids: /sort=(noi|pret)/.test(query) ? ids : [...ids].sort(),
    total: ids.length,
    posted: LISTINGS.filter((l) => ids.includes(l.id)).map((l) => [l.id, l.created_at]),
  };
}

const FILTERS: [string, string[]][] = [
  ["", ["a", "b", "c"]],
  ["file_format=pdf", ["b"]],
  ["file_format=PDF", ["b"]],
  ["file_format=psd", ["c"]],
  ["license_type=personal", ["a"]],
  ["license_type=extended", ["c"]],
  ["price_min=20", ["a", "b"]],
  ["price_max=50", ["b", "c"]],
  ["price_min=0&price_max=0", ["c"]],
  ["date=24h", ["a"]],
  ["date=saptamana", ["a", "b"]],
  ["date=oricand", ["a", "b", "c"]],
  ["verified=true", ["a", "c"]],
  ["sort=noi", ["a", "b", "c"]],
  ["sort=pret_asc", ["c", "b", "a"]],
  ["sort=pret_desc", ["a", "b", "c"]],
];

// The verified sellers' listings, per date filter, in each sort's order.
const BY_DATE: Record<string, string[]> = { "24h": ["a"], saptamana: ["a"], oricand: ["a", "c"] };
const COMBINED = Object.entries(BY_DATE).flatMap(([date, ids]) =>
  ["noi", "pret_asc", "pret_desc", "relevanta"].map((sort): [string, string[]] => [
    `verified=true&date=${date}&sort=${sort}`,
    sort === "pret_asc" ? [...ids].reverse() : ids,
  ]),
);

describe.each([
  ["without a search word", ""],
  ["with a search word", "q=fontul&"],
])("GET /listings %s", (_name, q) => {
  it.each([...FILTERS, ...COMBINED])("answers '%s' with exactly its listings", async (query, ids) => {
    expect(await answerTo(q + query)).toEqual(exactly(q + query, ids));
  });
});

describe("GET /listings with a licence that doesn't exist", () => {
  it("answers 422", async () => {
    const res = await t.app.inject({ method: "GET", url: "/listings?license_type=gratis" });
    expect(res.statusCode).toBe(422);
  });
});

describe("the suggestions", () => {
  it("take % and _ as typed, not as wildcards", async () => {
    const shop = await startTestApp();
    await shop.ctx.db.insertInto("users").values({ id: "semne", email: "semne@test.ro", password_hash: "x" }).execute();
    for (const title of ["50% reducere", "500 de icoane", "a_b fonturi", "axb fonturi", "c\\d pachet"]) {
      await shop.ctx.db
        .insertInto("listings")
        .values({
          user_id: "semne",
          title,
          description: "Un anunț de test pentru sugestii",
          category: "grafica",
          expires_at: new Date(Date.now() + 24 * HOUR).toISOString(),
        })
        .execute();
    }
    const suggest = async (q: string) =>
      (await shop.app.inject({ url: `/listings/suggest?q=${encodeURIComponent(q)}` })).json<string[]>();

    expect(await suggest("50%")).toEqual(["50% reducere"]);
    expect(await suggest("a_b")).toEqual(["a_b fonturi"]);
    expect(await suggest("c\\d")).toEqual(["c\\d pachet"]);
    await shop.app.close();
  });
});
