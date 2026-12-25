import { describe, it, expect, afterEach, beforeEach, vi } from "vitest";
import { existsSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { sql } from "kysely";
import { CreateListingRequestSchema } from "./routes.js";
import { startTestApp } from "../../testing/test-app.js";

type TestApp = Awaited<ReturnType<typeof startTestApp>>;

describe("CreateListingRequestSchema", () => {
  it("accepts the wizard's empty, inactive draft", () => {
    const r = CreateListingRequestSchema.safeParse({
      title: "",
      description: "",
      price_ron: null,
      category: "grafica",
      active: false,
    });
    expect(r.success).toBe(true);
  });

  it("refuses a live listing with a short title or description", () => {
    expect(
      CreateListingRequestSchema.safeParse({ title: "Abc", description: "long enough text", category: "grafica" })
        .success,
    ).toBe(false);
    expect(
      CreateListingRequestSchema.safeParse({
        title: "A fine title",
        description: "short",
        category: "grafica",
        active: true,
      }).success,
    ).toBe(false);
  });

  it("accepts a complete live listing, active by default", () => {
    const r = CreateListingRequestSchema.safeParse({
      title: "A fine title",
      description: "A description long enough",
      category: "grafica",
    });
    expect(r.success && r.data.active).toBe(true);
  });

  it("still needs a category, even for a draft", () => {
    expect(
      CreateListingRequestSchema.safeParse({ title: "", description: "", category: "", active: false }).success,
    ).toBe(false);
  });
});

describe("the listings routes' schemas", () => {
  it("answer a bad query and a bad body with their fixed messages, before they ask for a session", async () => {
    const t = await startTestApp();
    const query = await t.app.inject({ method: "GET", url: "/listings?per_page=500" });
    expect([query.statusCode, query.json()]).toEqual([422, { error: "Invalid query parameters" }]);
    for (const headers of [{}, t.bearer("someone")]) {
      const mine = await t.app.inject({ method: "GET", url: "/me/listings?active=maybe", headers });
      expect([mine.statusCode, mine.json()]).toEqual([422, { error: "Invalid query parameters" }]);
      const res = await t.app.inject({ method: "POST", url: "/listings", headers, payload: { title: 5 } });
      expect([res.statusCode, res.json()]).toEqual([422, { error: "Invalid request body" }]);
    }
    const signedOut = await t.app.inject({
      method: "POST",
      url: "/listings",
      payload: { title: "", description: "", category: "grafica", active: false },
    });
    expect(signedOut.statusCode).toBe(401);
    await t.app.close();
  });
});

describe("the weekly limit on published listings", () => {
  let t: Awaited<ReturnType<typeof startTestApp>>;
  afterEach(async () => {
    await t?.app.close();
  });

  async function seller() {
    t = await startTestApp();
    await t.ctx.db
      .insertInto("users")
      .values({ id: "seller", email: "seller@test.ro", password_hash: "x", email_verified: 1 })
      .execute();
    return t.bearer("seller");
  }

  async function create(headers: Record<string, string>, active: boolean) {
    const res = await t.app.inject({
      method: "POST",
      url: "/listings",
      headers,
      payload: { title: "Un anunț de test", description: "O descriere destul de lungă", category: "grafica", active },
    });
    return res;
  }

  async function publishDraft(headers: Record<string, string>) {
    const draft = (await create(headers, false)).json<{ id: string }>();
    await t.ctx.db
      .insertInto("listing_assets")
      .values({
        listing_id: draft.id,
        s3_key: `listings/${draft.id}/assets/a.zip`,
        original_filename: "a.zip",
        content_type: "application/zip",
        file_size_bytes: 4,
        position: 0,
      })
      .execute();
    return await t.app.inject({ method: "POST", url: `/listings/${draft.id}/publish`, headers });
  }

  it("lets the fifth listing of the week publish and refuses the sixth", async () => {
    const headers = await seller();
    for (let i = 0; i < 4; i++) expect((await create(headers, true)).statusCode).toBe(200);
    expect((await publishDraft(headers)).statusCode).toBe(200);
    expect((await publishDraft(headers)).statusCode).toBe(429);
    expect((await create(headers, true)).statusCode).toBe(429);
  });

  it("does not count abandoned drafts", async () => {
    const headers = await seller();
    for (let i = 0; i < 5; i++) expect((await create(headers, false)).statusCode).toBe(200);
    expect((await publishDraft(headers)).statusCode).toBe(200);
  });

  it("frees the slot when a published listing is older than a week", async () => {
    const headers = await seller();
    for (let i = 0; i < 5; i++) expect((await create(headers, true)).statusCode).toBe(200);
    await t.ctx.db
      .updateTable("listings")
      .set({ published_at: "2000-01-01 00:00:00" })
      .where("user_id", "=", "seller")
      .execute();
    expect((await publishDraft(headers)).statusCode).toBe(200);
  });
});

describe("the listing's reply", () => {
  it("does not hold the seller's phone number, signed out or signed in", async () => {
    const t = await startTestApp();
    await t.ctx.db
      .insertInto("users")
      .values([
        {
          id: "seller",
          email: "seller@test.ro",
          password_hash: "x",
          email_verified: 1,
          phone: "+40712345678",
          phone_verified: 1,
          display_name: "Vânzător",
        },
        { id: "buyer", email: "buyer@test.ro", password_hash: "x", email_verified: 1, phone_verified: 0 },
      ])
      .execute();
    await t.ctx.db
      .insertInto("listings")
      .values({
        id: "l1",
        user_id: "seller",
        title: "Pensule acuarelă pentru Procreate",
        description: "Treizeci de pensule de acuarelă",
        category: "grafica",
        expires_at: new Date(Date.now() + 86400_000).toISOString(),
        active: 1,
      })
      .execute();

    for (const headers of [{}, t.bearer("buyer")]) {
      const res = await t.app.inject({ method: "GET", url: "/listings/l1", headers });
      expect([res.statusCode, res.json().seller.display_name]).toEqual([200, "Vânzător"]);
      // Without the prefix, so a number rewritten as 07... is caught too.
      expect(res.body).not.toContain("712345678");
    }
    await t.app.close();
  });
});

function multipart(filename: string, mime: string, content: string) {
  const boundary = "----mercatus-test";
  const payload = `--${boundary}\r\nContent-Disposition: form-data; name="file"; filename="${filename}"\r\nContent-Type: ${mime}\r\n\r\n${content}\r\n--${boundary}--\r\n`;
  return { payload, contentType: `multipart/form-data; boundary=${boundary}` };
}

describe("deleting a listing", () => {
  let t: TestApp;
  afterEach(async () => {
    await t?.app.close();
  });

  const TITLE = "Pensule acuarelă pentru Procreate";
  const BYTES = "the brushes, zipped";

  async function users() {
    t = await startTestApp();
    await t.ctx.db
      .insertInto("users")
      .values([
        { id: "seller", email: "seller@test.ro", password_hash: "x", email_verified: 1, phone: "0712345678" },
        { id: "buyer", email: "buyer@test.ro", password_hash: "x", email_verified: 1 },
        { id: "other", email: "other@test.ro", password_hash: "x", email_verified: 1 },
      ])
      .execute();
  }

  async function listing(id: string, title = TITLE) {
    await t.ctx.db
      .insertInto("listings")
      .values({
        id,
        user_id: "seller",
        title,
        description: "Treizeci de pensule de acuarelă, pentru Procreate",
        price_ron: 50,
        category: "grafica",
        expires_at: new Date(Date.now() + 30 * 86400_000).toISOString(),
        active: 1,
        published_at: sql<string>`datetime('now')`,
      })
      .execute();
  }

  async function soldListing() {
    await users();
    await listing("sold");
    const key = "listings/sold/assets/brushes.zip";
    await t.ctx.db
      .insertInto("listing_assets")
      .values({
        id: "a1",
        listing_id: "sold",
        s3_key: key,
        original_filename: "brushes.zip",
        content_type: "application/zip",
        file_size_bytes: BYTES.length,
        position: 0,
      })
      .execute();
    mkdirSync(path.join(t.config.assetsDir, "listings", "sold", "assets"), { recursive: true });
    writeFileSync(path.join(t.config.assetsDir, key), BYTES);
    await t.ctx.db
      .insertInto("listing_images")
      .values({ id: "img1", listing_id: "sold", s3_key: "listings/sold/cover.png", position: 0 })
      .execute();
    await t.ctx.db.insertInto("favorites").values({ user_id: "buyer", listing_id: "sold" }).execute();

    const buyer = t.bearer("buyer");
    const order = await t.app.inject({
      method: "POST",
      url: "/orders",
      headers: buyer,
      payload: { listing_id: "sold" },
    });
    expect(order.statusCode).toBe(201);
    const orderId = order.json<{ order: { id: string } }>().order.id;
    const paid = await t.app.inject({ method: "POST", url: `/orders/${orderId}/mark-paid`, headers: buyer });
    expect(paid.statusCode).toBe(200);
    const review = await t.app.inject({
      method: "POST",
      url: "/listings/sold/reviews",
      headers: buyer,
      payload: { rating: 5, body: "Exact ce căutam" },
    });
    expect(review.statusCode).toBe(201);
    const payout = await t.app.inject({
      method: "POST",
      url: "/me/payouts",
      headers: t.bearer("seller"),
      payload: { request_id: "payout-0001" },
    });
    expect(payout.statusCode).toBe(201);
  }

  const remove = (id: string) =>
    t.app.inject({ method: "DELETE", url: `/listings/${id}`, headers: t.bearer("seller") });

  /** A listing with one file and one picture, both on the disk, and no order. */
  async function unsoldListing() {
    await users();
    await listing("unsold");
    const file = path.join(t.config.assetsDir, "listings", "unsold", "assets", "brushes.zip");
    const picture = path.join(t.config.uploadsDir, "listings", "unsold", "cover.png");
    mkdirSync(path.dirname(file), { recursive: true });
    mkdirSync(path.dirname(picture), { recursive: true });
    writeFileSync(file, BYTES);
    writeFileSync(picture, "a picture");
    await t.ctx.db
      .insertInto("listing_assets")
      .values({
        listing_id: "unsold",
        s3_key: "listings/unsold/assets/brushes.zip",
        original_filename: "brushes.zip",
        content_type: "application/zip",
        file_size_bytes: BYTES.length,
        position: 0,
      })
      .execute();
    await t.ctx.db
      .insertInto("listing_images")
      .values({ listing_id: "unsold", s3_key: "listings/unsold/cover.png", position: 0 })
      .execute();
    return { file, picture };
  }

  it("removes the files and pictures of a listing nobody bought", async () => {
    const { file, picture } = await unsoldListing();
    const address = "/uploads/listings/unsold/cover.png";
    expect((await t.app.inject({ method: "GET", url: address })).statusCode).toBe(200);
    expect((await remove("unsold")).statusCode).toBe(200);
    expect([existsSync(file), existsSync(picture)]).toEqual([false, false]);
    expect((await t.app.inject({ method: "GET", url: address })).statusCode).toBe(404);
  });

  it("answers as done when a file cannot be deleted, and still removes the others", async () => {
    const { file, picture } = await unsoldListing();
    // A folder where the picture was: deleting it as a file fails.
    rmSync(picture);
    mkdirSync(picture);
    const res = await remove("unsold");
    expect([res.statusCode, res.json()]).toEqual([200, {}]);
    expect(existsSync(file)).toBe(false);
  });

  it("hides a listing that has an order, and keeps the order, the review and the sale", async () => {
    await soldListing();
    const res = await remove("sold");
    expect([res.statusCode, res.json()]).toEqual([200, {}]);

    const orders = await t.app.inject({ method: "GET", url: "/orders", headers: t.bearer("buyer") });
    expect(orders.json()).toMatchObject([
      { listing_id: "sold", listing_title: TITLE, status: "paid", listing_hidden: true },
    ]);

    const reviews = await t.ctx.db.selectFrom("reviews").select("rating").where("listing_id", "=", "sold").execute();
    expect(reviews).toEqual([{ rating: 5 }]);

    const earnings = await t.app.inject({ method: "GET", url: "/me/earnings", headers: t.bearer("seller") });
    expect(earnings.json()).toMatchObject({
      sales_count: 1,
      gross_ron: 50,
      net_ron: 48.75,
      paid_out_ron: 48.75,
      balance_ron: 0,
      sales: [{ listing_id: "sold", title: TITLE, net_ron: 48.75 }],
    });

    const row = await t.ctx.db.selectFrom("listings").selectAll().where("id", "=", "sold").executeTakeFirst();
    expect([row?.active, row?.deleted_at]).toEqual([0, expect.any(String)]);
  });

  it("hides a listing whose only order failed", async () => {
    await users();
    await listing("tried");
    await t.ctx.db
      .insertInto("orders")
      .values({
        buyer_user_id: "buyer",
        listing_id: "tried",
        seller_user_id: "seller",
        amount_ron: 50,
        status: "failed",
        provider: "fake",
      })
      .execute();
    expect((await remove("tried")).statusCode).toBe(200);
    const row = await t.ctx.db.selectFrom("listings").selectAll().where("id", "=", "tried").executeTakeFirst();
    expect([row?.active, row?.deleted_at]).toEqual([0, expect.any(String)]);
  });

  it("deletes a listing nobody ordered", async () => {
    await users();
    await listing("unsold");
    const res = await remove("unsold");
    expect([res.statusCode, res.json()]).toEqual([200, {}]);
    const row = await t.ctx.db.selectFrom("listings").select("id").where("id", "=", "unsold").executeTakeFirst();
    expect(row).toBeUndefined();
  });

  it("lets the buyer who paid download a hidden listing's files, and nobody else", async () => {
    await soldListing();
    await remove("sold");

    for (const url of ["/listings/sold/assets/a1/download"]) {
      const served = await t.app.inject({ method: "GET", url, headers: t.bearer("buyer") });
      expect([url, served.statusCode, served.body]).toEqual([url, 200, BYTES]);
      for (const who of ["other", "seller"]) {
        const refused = await t.app.inject({ method: "GET", url, headers: t.bearer(who) });
        expect([url, who, refused.statusCode]).toEqual([url, who, 404]);
      }
    }

    const files = await t.app.inject({ method: "GET", url: "/listings/sold/assets", headers: t.bearer("buyer") });
    expect([files.statusCode, files.json()]).toEqual([
      200,
      [
        {
          id: "a1",
          original_filename: "brushes.zip",
          file_size_bytes: BYTES.length,
          content_type: "application/zip",
          position: 0,
        },
      ],
    ]);
    for (const headers of [{}, t.bearer("other"), t.bearer("seller")]) {
      expect((await t.app.inject({ method: "GET", url: "/listings/sold/assets", headers })).statusCode).toBe(404);
    }
  });

  it("answers every read and write of a hidden listing as if it did not exist", async () => {
    await soldListing();
    await remove("sold");
    const seller = t.bearer("seller");
    const buyer = t.bearer("buyer");
    const other = t.bearer("other");

    const notFound: [string, string, Record<string, string>, unknown?][] = [
      ["GET", "/listings/sold", {}],
      ["GET", "/listings/sold", buyer],
      ["GET", "/listings/sold", seller],
      ["GET", "/listings/sold/related", {}],
      ["GET", "/listings/sold/reviews", {}],
      ["GET", "/listings/sold/bundle-items", {}],
      ["PATCH", "/listings/sold", seller, { title: "Un titlu nou și bun" }],
      ["DELETE", "/listings/sold", seller],
      ["POST", "/listings/sold/publish", seller],
      ["POST", "/listings/sold/activate", seller],
      ["POST", "/listings/sold/deactivate", seller],
      ["POST", "/listings/sold/renew", seller],
      ["PATCH", "/listings/sold/images/reorder", seller, { order: ["img1"] }],
      ["DELETE", "/listings/sold/images/img1", seller],
      ["DELETE", "/listings/sold/assets/a1", seller],
      ["POST", "/listings/sold/bundle-items", seller, { child_listing_ids: ["elsewhere"] }],
      ["POST", "/listings/sold/reviews", buyer, { rating: 4 }],
      ["POST", "/listings/sold/conversations", other, { body: "Mai este disponibil?" }],
      ["POST", "/orders", other, { listing_id: "sold" }],
    ];
    for (const [method, url, headers, payload] of notFound) {
      const res = await t.app.inject({ method: method as "GET", url, headers, ...(payload ? { payload } : {}) });
      expect([method, url, res.statusCode]).toEqual([method, url, 404]);
    }
    for (const [url, file] of [
      ["/listings/sold/images", multipart("cover.png", "image/png", "png")],
      ["/listings/sold/assets", multipart("more.zip", "application/zip", "zip")],
    ] as const) {
      const res = await t.app.inject({
        method: "POST",
        url,
        headers: { ...seller, "content-type": file.contentType },
        payload: file.payload,
      });
      expect([url, res.statusCode]).toEqual([url, 404]);
    }

    const ids = (body: { listings: { id: string }[] } | { id: string }[]) =>
      (Array.isArray(body) ? body : body.listings).map((l) => l.id);
    for (const [url, headers] of [
      ["/listings", {}],
      ["/listings?q=Pensule", {}],
      ["/listings?user_id=seller", {}],
      ["/listings?user_id=seller&active=false", {}],
      ["/listings?q=Pensule&user_id=seller", {}],
      ["/me/listings", seller],
      ["/me/listings?active=false", seller],
      ["/users/seller/listings", {}],
      ["/users/seller/listings?active=false", {}],
      ["/me/favorites", buyer],
    ] as const) {
      const res = await t.app.inject({ method: "GET", url, headers });
      expect([url, res.statusCode, ids(res.json())]).toEqual([url, 200, []]);
    }
    const suggest = await t.app.inject({ method: "GET", url: "/listings/suggest?q=Pensule" });
    expect(suggest.json()).toEqual([]);

    const stats = await t.app.inject({ method: "GET", url: "/users/me/stats", headers: seller });
    expect(stats.json()).toMatchObject({
      listings: { active: 0, inactive: 0, expired: 0, expiring_soon: 0, weekly_post_count: 1 },
    });
  });

  it("hides a listing that was sold only inside a bundle, so the bundle's buyer keeps its file", async () => {
    await users();
    await listing("pack", "Pachet de pensule");
    await listing("child", "Pensula de acuarelă");
    await t.ctx.db.updateTable("listings").set({ is_bundle: 1 }).where("id", "=", "pack").execute();
    const key = "listings/child/assets/brush.zip";
    await t.ctx.db
      .insertInto("listing_assets")
      .values({
        id: "c1",
        listing_id: "child",
        s3_key: key,
        original_filename: "brush.zip",
        content_type: "application/zip",
        file_size_bytes: BYTES.length,
        position: 0,
      })
      .execute();
    mkdirSync(path.join(t.config.assetsDir, "listings", "child", "assets"), { recursive: true });
    writeFileSync(path.join(t.config.assetsDir, key), BYTES);
    await t.ctx.db
      .insertInto("orders")
      .values({
        id: "order",
        buyer_user_id: "buyer",
        listing_id: "pack",
        seller_user_id: "seller",
        amount_ron: 50,
        status: "paid",
        provider: "fake",
      })
      .execute();
    await t.ctx.db.insertInto("order_items").values({ order_id: "order", listing_id: "child", position: 0 }).execute();

    expect((await remove("child")).statusCode).toBe(200);

    const row = await t.ctx.db.selectFrom("listings").selectAll().where("id", "=", "child").executeTakeFirst();
    expect([row?.active, row?.deleted_at]).toEqual([0, expect.any(String)]);
    const served = await t.app.inject({
      method: "GET",
      url: "/listings/child/assets/c1/download",
      headers: t.bearer("buyer"),
    });
    expect([served.statusCode, served.body]).toEqual([200, BYTES]);
  });

  it("leaves a hidden listing out of the favourites count and the favourite ids", async () => {
    await soldListing();
    await listing("visible", "Un alt anunț");
    await t.ctx.db.insertInto("favorites").values({ user_id: "buyer", listing_id: "visible" }).execute();
    const buyer = t.bearer("buyer");

    const before = await t.app.inject({ method: "GET", url: "/users/me/stats", headers: buyer });
    expect(before.json()).toMatchObject({ favorites_count: 2 });

    await remove("sold");

    const stats = await t.app.inject({ method: "GET", url: "/users/me/stats", headers: buyer });
    expect(stats.json()).toMatchObject({ favorites_count: 1 });
    const ids = await t.app.inject({ method: "GET", url: "/me/favorites/ids", headers: buyer });
    expect(ids.json()).toEqual({ ids: ["visible"] });
  });

  it("flags a conversation about a hidden listing", async () => {
    await soldListing();
    const buyer = t.bearer("buyer");
    const started = await t.app.inject({
      method: "POST",
      url: "/listings/sold/conversations",
      headers: buyer,
      payload: { body: "Mulțumesc pentru pensule" },
    });
    expect(started.statusCode).toBe(200);
    const listingOf = async () => {
      const res = await t.app.inject({ method: "GET", url: "/conversations", headers: buyer });
      return res.json<{ listing: { title: string; listing_hidden: boolean } }[]>().map((c) => c.listing);
    };
    expect(await listingOf()).toMatchObject([{ title: TITLE, listing_hidden: false }]);

    await remove("sold");

    expect(await listingOf()).toMatchObject([{ title: TITLE, listing_hidden: true }]);
  });

  it("sends no first-download email for a hidden listing", async () => {
    await soldListing();
    const sent: { subject: string }[] = [];
    vi.spyOn(t.ctx.email, "send").mockImplementation(async (msg) => {
      sent.push(msg);
    });
    await listing("visible", "Un alt anunț");
    await t.ctx.db
      .insertInto("listing_assets")
      .values({
        id: "v1",
        listing_id: "visible",
        s3_key: "listings/visible/assets/v.zip",
        original_filename: "v.zip",
        content_type: "application/zip",
        file_size_bytes: 1,
        position: 0,
      })
      .execute();
    mkdirSync(path.join(t.config.assetsDir, "listings", "visible", "assets"), { recursive: true });
    writeFileSync(path.join(t.config.assetsDir, "listings/visible/assets/v.zip"), "v");
    await t.ctx.db
      .insertInto("orders")
      .values({
        buyer_user_id: "other",
        listing_id: "visible",
        seller_user_id: "seller",
        amount_ron: 50,
        status: "paid",
        provider: "fake",
      })
      .execute();
    await remove("sold");

    const hiddenDownload = await t.app.inject({
      method: "GET",
      url: "/listings/sold/assets/a1/download",
      headers: t.bearer("buyer"),
    });
    expect(hiddenDownload.statusCode).toBe(200);
    await new Promise((resolve) => setTimeout(resolve, 100));
    expect(sent).toEqual([]);

    const visibleDownload = await t.app.inject({
      method: "GET",
      url: "/listings/visible/assets/v1/download",
      headers: t.bearer("other"),
    });
    expect(visibleDownload.statusCode).toBe(200);
    await vi.waitFor(() => expect(sent).toHaveLength(1));
    expect(sent[0]?.subject).toContain("Un alt anunț");
  });
});

describe("activating a listing", () => {
  let t: TestApp;
  afterEach(async () => {
    await t?.app.close();
  });

  async function seller() {
    t = await startTestApp();
    await t.ctx.db
      .insertInto("users")
      .values({ id: "seller", email: "seller@test.ro", password_hash: "x", email_verified: 1 })
      .execute();
    return t.bearer("seller");
  }

  async function create(headers: Record<string, string>, active: boolean, title = "Un anunț de test") {
    const res = await t.app.inject({
      method: "POST",
      url: "/listings",
      headers,
      payload: { title, description: "O descriere destul de lungă", category: "grafica", active },
    });
    expect(res.statusCode).toBe(200);
    return res.json<{ id: string }>().id;
  }

  async function addFile(listingId: string) {
    await t.ctx.db
      .insertInto("listing_assets")
      .values({
        listing_id: listingId,
        s3_key: `listings/${listingId}/assets/a.zip`,
        original_filename: "a.zip",
        content_type: "application/zip",
        file_size_bytes: 4,
        position: 0,
      })
      .execute();
  }

  const activate = (id: string, headers: Record<string, string>) =>
    t.app.inject({ method: "POST", url: `/listings/${id}/activate`, headers });

  it("refuses a draft with no file", async () => {
    const headers = await seller();
    const draft = await create(headers, false);
    const res = await activate(draft, headers);
    expect([res.statusCode, res.json()]).toEqual([
      422,
      { error: "cel puțin un fișier descărcabil este necesar pentru publicare" },
    ]);
  });

  it("refuses a draft whose details publishing would refuse", async () => {
    const headers = await seller();
    const draft = await create(headers, false, "Abc");
    await addFile(draft);
    const res = await activate(draft, headers);
    expect([res.statusCode, res.json()]).toEqual([422, { error: "Invalid listing data" }]);
  });

  it("refuses a draft with a file when five listings went live this week", async () => {
    const headers = await seller();
    for (let i = 0; i < 5; i++) await create(headers, true);
    const draft = await create(headers, false);
    await addFile(draft);
    expect((await activate(draft, headers)).statusCode).toBe(429);
  });

  it("re-activates a listing published before, with no weekly check", async () => {
    const headers = await seller();
    const old = await create(headers, true);
    await addFile(old);
    await t.ctx.db
      .updateTable("listings")
      .set({ published_at: sql<string>`datetime('now', '-10 days')` })
      .where("id", "=", old)
      .execute();
    expect((await t.app.inject({ method: "POST", url: `/listings/${old}/deactivate`, headers })).statusCode).toBe(200);
    for (let i = 0; i < 5; i++) await create(headers, true);
    const res = await activate(old, headers);
    expect([res.statusCode, res.json<{ active: boolean }>().active]).toEqual([200, true]);
  });

  it("refuses a listing published before whose files are gone", async () => {
    const headers = await seller();
    const old = await create(headers, true);
    expect((await t.app.inject({ method: "POST", url: `/listings/${old}/deactivate`, headers })).statusCode).toBe(200);
    const res = await activate(old, headers);
    expect([res.statusCode, res.json()]).toEqual([
      422,
      { error: "cel puțin un fișier descărcabil este necesar pentru publicare" },
    ]);
  });

  it("starts the 30 days at the first publish, by either route, and not again after it", async () => {
    const headers = await seller();
    const created32DaysAgo = new Date(Date.now() - 2 * 86_400_000).toISOString();
    const thirtyDaysAway = (expiresAt: string) => (Date.parse(expiresAt) - Date.now()) / 86_400_000;

    for (const route of ["publish", "activate"]) {
      const draft = await create(headers, false);
      await addFile(draft);
      await t.ctx.db.updateTable("listings").set({ expires_at: created32DaysAgo }).where("id", "=", draft).execute();

      const res = await t.app.inject({ method: "POST", url: `/listings/${draft}/${route}`, headers });

      expect(res.statusCode, route).toBe(200);
      expect(thirtyDaysAway(res.json<{ expires_at: string }>().expires_at), route).toBeCloseTo(30, 2);
      expect((await t.app.inject({ method: "GET", url: `/listings/${draft}` })).statusCode, route).toBe(200);

      const later = new Date(Date.now() + 86_400_000).toISOString();
      await t.ctx.db.updateTable("listings").set({ expires_at: later }).where("id", "=", draft).execute();
      const again = await t.app.inject({ method: "POST", url: `/listings/${draft}/${route}`, headers });
      expect(again.json<{ expires_at: string }>().expires_at, route).toBe(later);
    }
  });

  it("refuses a price below 0 on create and on edit, and keeps the old one", async () => {
    const headers = await seller();
    const payload = { title: "Un anunț de test", description: "O descriere destul de lungă", category: "grafica" };
    const created = await t.app.inject({
      method: "POST",
      url: "/listings",
      headers,
      payload: { ...payload, price_ron: -5 },
    });
    expect(created.statusCode).toBe(422);

    const id = await create(headers, true);
    const patch = (price_ron: number) =>
      t.app.inject({ method: "PATCH", url: `/listings/${id}`, headers, payload: { price_ron } });
    expect((await patch(20)).statusCode).toBe(200);
    expect((await patch(-5)).statusCode).toBe(422);
    expect((await patch(0)).statusCode).toBe(200);
    const row = await t.ctx.db
      .selectFrom("listings")
      .select("price_ron")
      .where("id", "=", id)
      .executeTakeFirstOrThrow();
    expect(row.price_ron).toBe(0);
  });
});

describe("public listing reads", () => {
  let t: TestApp;
  afterEach(async () => {
    await t?.app.close();
  });

  async function seeded() {
    t = await startTestApp();
    await t.ctx.db
      .insertInto("users")
      .values([
        { id: "seller", email: "seller@test.ro", password_hash: "x", email_verified: 1 },
        { id: "other", email: "other@test.ro", password_hash: "x", email_verified: 1 },
      ])
      .execute();
    const future = new Date(Date.now() + 30 * 86400_000).toISOString();
    const past = new Date(Date.now() - 86400_000).toISOString();
    const row = (id: string, active: number, expires_at: string) => ({
      id,
      user_id: "seller",
      title: `Pensule ${id}`,
      description: "Treizeci de pensule de acuarelă, pentru Procreate",
      price_ron: 50,
      category: "grafica",
      expires_at,
      active,
    });
    await t.ctx.db
      .insertInto("listings")
      .values([row("live", 1, future), row("draft", 0, future), row("expired", 1, past)])
      .execute();
  }

  const ids = async (url: string, headers: Record<string, string> = {}) => {
    const res = await t.app.inject({ method: "GET", url, headers });
    expect([url, res.statusCode]).toEqual([url, 200]);
    const body = res.json<{ listings: { id: string }[] } | { id: string }[]>();
    return (Array.isArray(body) ? body : body.listings).map((l) => l.id).sort();
  };

  it("gives a stranger only the published, unexpired listings, whatever active asks for", async () => {
    await seeded();
    const urls = [
      "/users/seller/listings",
      "/users/seller/listings?active=false",
      "/users/seller/listings?active=true",
      "/listings?user_id=seller",
      "/listings?user_id=seller&active=false",
      "/listings?user_id=seller&active=true",
    ];
    for (const headers of [{}, t.bearer("other")]) {
      for (const url of urls) expect([url, await ids(url, headers)]).toEqual([url, ["live"]]);
    }
    const total = await t.app.inject({ method: "GET", url: "/listings?user_id=seller&active=false" });
    expect(total.json()).toMatchObject({ total_count: 1 });
  });

  it("gives the seller signed in the same lists as before, the active filter included", async () => {
    await seeded();
    const seller = t.bearer("seller");
    expect(await ids("/users/seller/listings?active=false", seller)).toEqual(["draft"]);
    expect(await ids("/users/seller/listings", seller)).toEqual(["draft", "expired", "live"]);
    expect(await ids("/listings?user_id=seller", seller)).toEqual(["draft", "expired", "live"]);
  });

  it("does not read active=false on /listings as true: the route has no active filter", async () => {
    await seeded();
    expect(await ids("/listings?user_id=seller&active=false", t.bearer("seller"))).toEqual([
      "draft",
      "expired",
      "live",
    ]);
  });

  it.each(["true", "1"])("reads verified=%s as asked: only the sellers with a confirmed number", async (value) => {
    await seeded();
    expect(await ids(`/listings?verified=${value}`)).toEqual([]);
    await t.ctx.db.updateTable("users").set({ phone_verified: 1 }).where("id", "=", "seller").execute();
    expect(await ids(`/listings?verified=${value}`)).toEqual(["live"]);
  });

  it.each(["false", "0"])("reads verified=%s as no filter", async (value) => {
    await seeded();
    expect(await ids(`/listings?verified=${value}`)).toEqual(["live"]);
  });

  it("suggests the titles of published, unexpired listings only", async () => {
    await seeded();
    const aMinuteAgo = new Date(Date.now() - 60_000).toISOString();
    await t.ctx.db.updateTable("listings").set({ expires_at: aMinuteAgo }).where("id", "=", "expired").execute();
    await t.ctx.db
      .insertInto("listings")
      .values({
        id: "deactivated",
        user_id: "seller",
        title: "Pensule deactivated",
        description: "Treizeci de pensule de acuarelă, pentru Procreate",
        price_ron: 50,
        category: "grafica",
        expires_at: new Date(Date.now() + 30 * 86400_000).toISOString(),
        active: 0,
        published_at: "2026-01-01 10:00:00",
      })
      .execute();

    for (const headers of [{}, t.bearer("seller")]) {
      const res = await t.app.inject({ method: "GET", url: "/listings/suggest?q=pens", headers });
      expect([res.statusCode, res.json()]).toEqual([200, ["Pensule live"]]);
    }
  });

  it("suggests at most 20 titles, and none before a letter is typed", async () => {
    await seeded();
    const suggest = async (query: string) => {
      const res = await t.app.inject({ method: "GET", url: `/listings/suggest?${query}` });
      return [res.statusCode, res.json()];
    };
    expect(await suggest("q=Pens&limit=20")).toEqual([200, ["Pensule live"]]);
    expect(await suggest("q=Pens&limit=21")).toEqual([422, { error: "Invalid query parameters" }]);
    expect(await suggest("q=")).toEqual([200, []]);
    expect(await suggest("q=%20&limit=20")).toEqual([200, []]);
  });

  it.each(["yes", "False", ""])("refuses verified=%j like any other bad filter", async (value) => {
    await seeded();
    const res = await t.app.inject({ method: "GET", url: `/listings?verified=${value}` });
    expect([res.statusCode, res.json()]).toEqual([422, { error: "Invalid query parameters" }]);
  });
});

describe("the stats' weekly count", () => {
  it("counts the listings published in the last week, not the ones created", async () => {
    const t = await startTestApp();
    await t.ctx.db
      .insertInto("users")
      .values({ id: "seller", email: "seller@test.ro", password_hash: "x", email_verified: 1 })
      .execute();
    const row = (id: string, published_at: string | null) => ({
      id,
      user_id: "seller",
      title: `Anunț ${id}`,
      description: "O descriere destul de lungă",
      category: "grafica",
      expires_at: new Date(Date.now() + 86400_000).toISOString(),
      active: published_at ? 1 : 0,
      published_at,
    });
    await t.ctx.db
      .insertInto("listings")
      .values([
        row("draft1", null),
        row("draft2", null),
        row("fresh", new Date().toISOString().slice(0, 19).replace("T", " ")),
        row("old", "2000-01-01 00:00:00"),
      ])
      .execute();
    const res = await t.app.inject({ method: "GET", url: "/users/me/stats", headers: t.bearer("seller") });
    expect(res.json()).toMatchObject({ listings: { weekly_post_count: 1, weekly_post_limit: 5 } });
    await t.app.close();
  });

  it("dates the reset a week after the oldest publication in the window, not after its creation", async () => {
    const t = await startTestApp();
    await t.ctx.db
      .insertInto("users")
      .values({ id: "seller", email: "seller@test.ro", password_hash: "x", email_verified: 1 })
      .execute();
    const sql = (daysAgo: number) =>
      new Date(Date.now() - daysAgo * 86400_000).toISOString().slice(0, 19).replace("T", " ");
    await t.ctx.db
      .insertInto("listings")
      .values({
        id: "late",
        user_id: "seller",
        title: "Anunț late",
        description: "O descriere destul de lungă",
        category: "grafica",
        expires_at: new Date(Date.now() + 86400_000).toISOString(),
        active: 1,
        created_at: sql(30),
        published_at: sql(2),
      })
      .execute();
    const res = await t.app.inject({ method: "GET", url: "/users/me/stats", headers: t.bearer("seller") });
    const resetsAt = new Date(res.json<{ listings: { week_resets_at: string } }>().listings.week_resets_at).getTime();
    expect(Math.abs(resetsAt - (Date.now() + 5 * 86400_000))).toBeLessThan(10_000);
    await t.app.close();
  });
});

describe("GET /me/listings?expiring_days", () => {
  let t: TestApp;
  afterEach(async () => {
    await t?.app.close();
  });

  it("lists the live listings that expire within the days asked, soonest first", async () => {
    t = await startTestApp();
    for (const id of ["seller", "other"]) {
      await t.ctx.db
        .insertInto("users")
        .values({ id, email: `${id}@test.ro`, password_hash: "x", email_verified: 1 })
        .execute();
    }
    const inHours = (hours: number) => new Date(Date.now() + hours * 60 * 60 * 1000).toISOString();
    const add = (title: string, expiresAt: string, extra: { user_id?: string; active?: number } = {}) =>
      t.ctx.db
        .insertInto("listings")
        .values({
          user_id: "seller",
          title,
          description: "O descriere destul de lungă",
          category: "grafica",
          active: 1,
          expires_at: expiresAt,
          ...extra,
        })
        .execute();
    await add("in twenty days", inHours(20 * 24));
    // SQLite's own form and the ISO form an hour earlier on the same day: as text they sort the other way round.
    await add("in five days", sql<string>`datetime('now', '+5 days')` as unknown as string);
    await add("in under five days", inHours(5 * 24 - 1));
    await add("in an hour", inHours(1));
    await add("expired an hour ago", inHours(-1));
    await add("paused", inHours(48), { active: 0 });
    await add("another seller's", inHours(48), { user_id: "other" });
    await add("deleted", inHours(48));
    await t.ctx.db
      .updateTable("listings")
      .set({ deleted_at: inHours(0) })
      .where("title", "=", "deleted")
      .execute();

    const get = async (query: string) => {
      const res = await t.app.inject({ method: "GET", url: `/me/listings?${query}`, headers: t.bearer("seller") });
      return res.json<{ listings: { title: string }[]; total_count: number }>();
    };
    const week = await get("expiring_days=7");
    expect(week.listings.map((l) => l.title)).toEqual(["in an hour", "in under five days", "in five days"]);
    expect(week.total_count).toBe(3);
    expect((await get("expiring_days=1")).listings.map((l) => l.title)).toEqual(["in an hour"]);
    for (const bad of ["0", "31", "soon"]) {
      const res = await t.app.inject({
        method: "GET",
        url: `/me/listings?expiring_days=${bad}`,
        headers: t.bearer("seller"),
      });
      expect([bad, res.statusCode]).toEqual([bad, 422]);
    }
  });
});

describe.each(["UTC", "Europe/Bucharest", "America/New_York"])("an end in SQLite's form, on a server in %s", (zone) => {
  let t: TestApp;

  beforeEach(async () => {
    vi.stubEnv("TZ", zone);
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime("2026-12-22T12:00:00Z");
    t = await startTestApp();
  });
  afterEach(async () => {
    vi.useRealTimers();
    vi.unstubAllEnvs();
    await t.app.close();
  });

  async function listingThatEnds(expires_at: string, active = 1) {
    await t.ctx.db
      .insertInto("users")
      .values({ id: "seller", email: "seller@test.ro", password_hash: "x", email_verified: 1 })
      .execute();
    await t.ctx.db
      .insertInto("listings")
      .values({
        id: "l1",
        user_id: "seller",
        title: "Pensule acuarelă pentru Procreate",
        description: "Treizeci de pensule de acuarelă",
        category: "grafica",
        expires_at,
        active,
        published_at: "2026-11-22 12:00:00",
      })
      .execute();
    await t.ctx.db
      .insertInto("listing_assets")
      .values({
        listing_id: "l1",
        s3_key: "listings/l1/assets/a.zip",
        original_filename: "a.zip",
        content_type: "application/zip",
        file_size_bytes: 4,
        position: 0,
      })
      .execute();
  }

  const status = async (method: "GET" | "POST", url: string) =>
    (await t.app.inject({ method, url, headers: method === "POST" ? t.bearer("seller") : {} })).statusCode;

  it.each([
    ["opens for a visitor an hour before the end", "2026-12-22 13:00:00", 200],
    ["is not found an hour after it", "2026-12-22 11:00:00", 404],
  ])("%s", async (_, expiresAt, expected) => {
    await listingThatEnds(expiresAt);
    expect(await status("GET", "/listings/l1")).toBe(expected);
  });

  it.each([
    ["is activated by its seller an hour before the end", "2026-12-22 13:00:00", 200],
    ["is not activated an hour after it", "2026-12-22 11:00:00", 409],
  ])("%s", async (_, expiresAt, expected) => {
    await listingThatEnds(expiresAt, 0);
    expect(await status("POST", "/listings/l1/activate")).toBe(expected);
  });

  it.each([
    ["is renewed again 90 minutes after the last renewal", "2027-01-21 10:30:00", 200],
    ["is not renewed again 30 minutes after it", "2027-01-21 11:30:00", 429],
  ])("%s", async (_, expiresAt, expected) => {
    await listingThatEnds(expiresAt);
    expect(await status("POST", "/listings/l1/renew")).toBe(expected);
  });
});
