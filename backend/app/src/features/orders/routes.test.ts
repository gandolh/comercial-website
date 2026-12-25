import { describe, it, expect, afterEach, vi } from "vitest";
import { buildApp } from "../../app.js";
import { FakePaymentProvider } from "./service.js";
import { startTestApp } from "../../testing/test-app.js";

type TestApp = Awaited<ReturnType<typeof startTestApp>>;

describe("FakePaymentProvider", () => {
  it("returns the local return page marked paid, with the order id", async () => {
    const r = await new FakePaymentProvider().createCheckout({
      orderId: "o1",
      amountRon: 49,
      listingTitle: "X",
      returnUrl: "http://app/comanda",
      cancelUrl: "http://app/anunt",
    });
    expect(r.checkoutUrl).toBe("http://app/comanda?order_id=o1&provider=fake&status=paid");
    expect(r.providerRef).toBe("fake_ref_o1");
  });
});

describe("the fake purchase", () => {
  let t: TestApp;
  afterEach(async () => {
    await t?.app.close();
  });

  async function seed() {
    t = await startTestApp();
    await t.ctx.db
      .insertInto("users")
      .values([
        { id: "seller", email: "seller@test.ro", password_hash: "x", email_verified: 1 },
        { id: "buyer", email: "buyer@test.ro", password_hash: "x", email_verified: 1 },
      ])
      .execute();
    await t.ctx.db
      .insertInto("listings")
      .values({
        id: "paid",
        user_id: "seller",
        title: "Pachet plătit",
        description: "Un pachet de test plătit",
        price_ron: 49,
        category: "grafica",
        expires_at: new Date(Date.now() + 86400_000).toISOString(),
        active: 1,
      })
      .execute();
  }

  it("logs why a payment page could not be opened, with the order and nothing of the buyer", async () => {
    await seed();
    const lines: string[] = [];
    const stream = { write: (line: string) => void lines.push(line) };
    const { app } = await buildApp(t.config, { ward: null, server: { logger: { level: "info", stream } } });
    vi.spyOn(FakePaymentProvider.prototype, "createCheckout").mockRejectedValueOnce(new Error("no answer in time"));

    const answer = await app.inject({
      method: "POST",
      url: "/orders",
      headers: t.bearer("buyer"),
      payload: { listing_id: "paid" },
    });

    expect(answer.statusCode).toBe(500);
    const order = await t.ctx.db.selectFrom("orders").select(["id", "status"]).executeTakeFirstOrThrow();
    expect(order.status).toBe("pending");
    const logged = lines.filter((line) => line.includes("no answer in time"));
    expect(logged).toHaveLength(1);
    expect(logged[0]).toContain(order.id);
    expect(logged[0]).not.toContain("buyer");
    await app.close();
  });

  const buy = () =>
    t.app.inject({ method: "POST", url: "/orders", headers: t.bearer("buyer"), payload: { listing_id: "paid" } });
  const expireAnHourAgo = () =>
    t.ctx.db
      .updateTable("listings")
      .set({ expires_at: new Date(Date.now() - 3600_000).toISOString() })
      .where("id", "=", "paid")
      .execute();
  const orders = () => t.ctx.db.selectFrom("orders").select(["status", "amount_ron"]).execute();

  it("sells no listing whose 30 days have passed", async () => {
    await seed();
    await expireAnHourAgo();
    const answer = await buy();
    expect([answer.statusCode, answer.json()]).toEqual([422, { error: "Anunțul nu este activ" }]);
    expect(await orders()).toEqual([]);
  });

  it("leaves a waiting order as it was when the listing has expired", async () => {
    await seed();
    expect((await buy()).statusCode).toBe(201);
    await t.ctx.db.updateTable("listings").set({ price_ron: 80 }).where("id", "=", "paid").execute();
    await expireAnHourAgo();
    expect((await buy()).statusCode).toBe(422);
    expect(await orders()).toEqual([{ status: "pending", amount_ron: 49 }]);
  });

  it("still tells a buyer who paid that they have an expired listing", async () => {
    await seed();
    const { order } = (await buy()).json<{ order: { id: string } }>();
    await t.app.inject({ method: "POST", url: `/orders/${order.id}/mark-paid`, headers: t.bearer("buyer") });
    await expireAnHourAgo();
    const answer = await buy();
    expect([answer.statusCode, answer.json<{ already_paid: boolean }>().already_paid]).toEqual([200, true]);
  });

  it("creates an order, lets only the buyer mark it paid, and is idempotent", async () => {
    await seed();
    const created = await t.app.inject({
      method: "POST",
      url: "/orders",
      headers: t.bearer("buyer"),
      payload: {
        listing_id: "paid",
        return_url: "http://localhost:5173/comanda",
        cancel_url: "http://localhost:5173/",
      },
    });
    expect(created.statusCode).toBeLessThan(300);
    const orderId = created.json<{ order: { id: string } }>().order?.id ?? created.json<{ id: string }>().id;
    expect(orderId).toBeTruthy();

    const bySeller = await t.app.inject({
      method: "POST",
      url: `/orders/${orderId}/mark-paid`,
      headers: t.bearer("seller"),
    });
    expect(bySeller.statusCode).toBe(404);
    const paid = await t.app.inject({
      method: "POST",
      url: `/orders/${orderId}/mark-paid`,
      headers: t.bearer("buyer"),
    });
    expect(paid.statusCode).toBe(200);
    const again = await t.app.inject({
      method: "POST",
      url: `/orders/${orderId}/mark-paid`,
      headers: t.bearer("buyer"),
    });
    expect(again.json<{ message: string }>().message).toBe("Already paid");
  });

  it("pays a waiting order at the listing's price of the moment, and never reprices a paid one", async () => {
    await seed();
    const buy = () =>
      t.app.inject({ method: "POST", url: "/orders", headers: t.bearer("buyer"), payload: { listing_id: "paid" } });
    const price = (price_ron: number) =>
      t.ctx.db.updateTable("listings").set({ price_ron }).where("id", "=", "paid").execute();
    type Checkout = { order: { id: string; amount_ron: number } };

    await price(50);
    const first = (await buy()).json<Checkout>().order;
    expect(first.amount_ron).toBe(50);

    await price(10);
    const second = (await buy()).json<Checkout>().order;
    expect([second.id, second.amount_ron]).toEqual([first.id, 10]);

    const paid = await t.app.inject({
      method: "POST",
      url: `/orders/${first.id}/mark-paid`,
      headers: t.bearer("buyer"),
    });
    expect(paid.json<Checkout>().order.amount_ron).toBe(10);

    await price(80);
    expect((await buy()).json<Checkout>().order.amount_ron).toBe(10);
  });

  it("names the listing on every order it returns, so the orders page can show the title", async () => {
    await seed();
    const created = await t.app.inject({
      method: "POST",
      url: "/orders",
      headers: t.bearer("buyer"),
      payload: { listing_id: "paid" },
    });
    const orderId = created.json<{ order: { id: string; listing_title: string } }>().order.id;
    expect(created.json<{ order: { listing_title: string } }>().order.listing_title).toBe("Pachet plătit");

    const paid = await t.app.inject({
      method: "POST",
      url: `/orders/${orderId}/mark-paid`,
      headers: t.bearer("buyer"),
    });
    expect(paid.json<{ order: { listing_title: string } }>().order.listing_title).toBe("Pachet plătit");

    const list = await t.app.inject({ method: "GET", url: "/orders", headers: t.bearer("buyer") });
    expect(list.json<{ listing_title: string }[]>().map((o) => o.listing_title)).toEqual(["Pachet plătit"]);

    const one = await t.app.inject({ method: "GET", url: `/orders/${orderId}`, headers: t.bearer("buyer") });
    expect(one.json<{ listing_title: string }>().listing_title).toBe("Pachet plătit");
  });

  it("says on each order whether the listing's page can be opened", async () => {
    await seed();
    const created = await t.app.inject({
      method: "POST",
      url: "/orders",
      headers: t.bearer("buyer"),
      payload: { listing_id: "paid" },
    });
    const { order } = created.json<{ order: { id: string; listing_open: boolean } }>();
    expect(order.listing_open).toBe(true);
    const open = async () => {
      const list = await t.app.inject({ method: "GET", url: "/orders", headers: t.bearer("buyer") });
      const one = await t.app.inject({ method: "GET", url: `/orders/${order.id}`, headers: t.bearer("buyer") });
      return [
        list.json<{ listing_open: boolean }[]>()[0]?.listing_open,
        one.json<{ listing_open: boolean }>().listing_open,
      ];
    };
    const set = (values: Record<string, unknown>) =>
      t.ctx.db.updateTable("listings").set(values).where("id", "=", "paid").execute();
    const later = new Date(Date.now() + 86400_000).toISOString();
    // An hour ago in ISO text: as text it can sort after SQLite's datetime('now') on the same day.
    const earlier = new Date(Date.now() - 3600_000).toISOString();

    expect(await open()).toEqual([true, true]);
    await set({ active: 0 });
    expect(await open()).toEqual([false, false]);
    await set({ active: 1, expires_at: earlier });
    expect(await open()).toEqual([false, false]);
    await set({ expires_at: later, deleted_at: new Date().toISOString() });
    expect(await open()).toEqual([false, false]);
  });

  it("has no payment webhook any more", async () => {
    await seed();
    const res = await t.app.inject({ method: "POST", url: "/orders/webhook", payload: { order_id: "x", paid: true } });
    expect(res.statusCode).toBe(404);
  });
});

describe("the order's schema", () => {
  it("answers a bad return URL 422 with zod's message, before it asks for a session (validation runs first)", async () => {
    const t = await startTestApp();
    for (const headers of [{}, t.bearer("someone")]) {
      const res = await t.app.inject({
        method: "POST",
        url: "/orders",
        headers,
        payload: { listing_id: "any", return_url: "not a url" },
      });
      expect([res.statusCode, res.json()]).toEqual([422, { error: "Invalid URL" }]);
    }
    const signedOut = await t.app.inject({ method: "POST", url: "/orders", payload: { listing_id: "any" } });
    expect(signedOut.statusCode).toBe(401);
    await t.app.close();
  });
});

describe("a bundle order's files", () => {
  let t: TestApp;
  afterEach(async () => {
    await t?.app.close();
  });

  const listing = (id: string, price: number | null, extra: Record<string, unknown> = {}) => ({
    id,
    user_id: "seller",
    title: `Anunț ${id}`,
    description: "O descriere destul de lungă",
    price_ron: price,
    category: "grafica",
    expires_at: new Date(Date.now() + 86400_000).toISOString(),
    active: 1,
    is_bundle: 0,
    ...extra,
  });

  it("lists the children the buyer may download, hidden bundle or hidden child included, and none before payment", async () => {
    t = await startTestApp();
    await t.ctx.db
      .insertInto("users")
      .values([
        { id: "seller", email: "seller@test.ro", password_hash: "x", email_verified: 1 },
        { id: "buyer", email: "buyer@test.ro", password_hash: "x", email_verified: 1 },
        { id: "other", email: "other@test.ro", password_hash: "x", email_verified: 1 },
      ])
      .execute();
    const gone = new Date().toISOString();
    await t.ctx.db
      .insertInto("listings")
      .values([
        listing("bundle", 90, { is_bundle: 1, deleted_at: gone, active: 0 }),
        listing("c1", 30),
        listing("c2", 40, { deleted_at: gone, active: 0 }),
      ])
      .execute();
    const order = (buyer: string, status: string) => ({
      id: `order-${buyer}`,
      buyer_user_id: buyer,
      listing_id: "bundle",
      seller_user_id: "seller",
      amount_ron: 90,
      status,
      provider: "fake",
    });
    await t.ctx.db
      .insertInto("orders")
      .values([order("buyer", "paid"), order("other", "pending")])
      .execute();
    await t.ctx.db
      .insertInto("order_items")
      .values(
        ["order-buyer", "order-other"].flatMap((order_id) => [
          { order_id, listing_id: "c1", position: 0 },
          { order_id, listing_id: "c2", position: 1 },
        ]),
      )
      .execute();

    const bought = await t.app.inject({ method: "GET", url: "/orders", headers: t.bearer("buyer") });
    expect(bought.json()).toMatchObject([
      {
        listing_hidden: true,
        children: [
          { listing_id: "c1", title: "Anunț c1" },
          { listing_id: "c2", title: "Anunț c2" },
        ],
      },
    ]);
    const pending = await t.app.inject({ method: "GET", url: "/orders", headers: t.bearer("other") });
    expect(pending.json()).toMatchObject([{ children: [] }]);
  });
});

describe("an order's files_updated_at", () => {
  let t: TestApp;
  afterEach(async () => {
    vi.unstubAllEnvs();
    await t?.app.close();
  });

  const ISO_EARLY = "2026-12-10T09:00:00.000Z";
  const ISO_LATE = "2026-12-14T09:00:00.000Z";

  async function dateFor(
    order: { status: string; paid_at: string | null },
    files: { own?: string | null; children?: (string | null)[] },
  ) {
    t = await startTestApp();
    await t.ctx.db
      .insertInto("users")
      .values([
        { id: "seller", email: "seller@test.ro", password_hash: "x", email_verified: 1 },
        { id: "buyer", email: "buyer@test.ro", password_hash: "x", email_verified: 1 },
      ])
      .execute();
    const listing = (id: string, filesUpdatedAt: string | null) => ({
      id,
      user_id: "seller",
      title: `Anunț ${id}`,
      description: "O descriere destul de lungă",
      price_ron: 49,
      category: "grafica",
      expires_at: new Date(Date.now() + 86400_000).toISOString(),
      active: 1,
      files_updated_at: filesUpdatedAt,
    });
    const children = files.children ?? [];
    await t.ctx.db
      .insertInto("listings")
      .values([listing("bought", files.own ?? null), ...children.map((date, i) => listing(`child${i}`, date))])
      .execute();
    await t.ctx.db
      .insertInto("orders")
      .values({
        id: "order",
        buyer_user_id: "buyer",
        listing_id: "bought",
        seller_user_id: "seller",
        amount_ron: 49,
        provider: "fake",
        ...order,
      })
      .execute();
    if (children.length > 0) {
      await t.ctx.db
        .insertInto("order_items")
        .values(children.map((_, i) => ({ order_id: "order", listing_id: `child${i}`, position: i })))
        .execute();
    }
    const res = await t.app.inject({ method: "GET", url: "/orders", headers: t.bearer("buyer") });
    expect(res.statusCode).toBe(200);
    return res.json<{ files_updated_at: string | null }[]>()[0]?.files_updated_at;
  }

  it("is null on an unpaid order", async () => {
    expect(await dateFor({ status: "pending", paid_at: null }, { own: ISO_LATE })).toBeNull();
  });

  it("is null when the files changed before the payment, and on a listing nobody touched", async () => {
    expect(await dateFor({ status: "paid", paid_at: ISO_LATE }, { own: ISO_EARLY })).toBeNull();
    await t.app.close();
    expect(await dateFor({ status: "paid", paid_at: ISO_LATE }, { own: null })).toBeNull();
  });

  it("is the date when the files changed after the payment", async () => {
    expect(await dateFor({ status: "paid", paid_at: ISO_EARLY }, { own: ISO_LATE })).toBe(ISO_LATE);
  });

  it.each(["UTC", "Europe/Bucharest", "America/New_York"])("reads SQLite's paid_at as UTC in %s", async (zone) => {
    vi.stubEnv("TZ", zone);
    const sameDay = "2026-12-10T10:30:00.000Z";
    expect(await dateFor({ status: "paid", paid_at: "2026-12-10 10:00:00" }, { own: sameDay })).toBe(sameDay);
    await t.app.close();
    expect(await dateFor({ status: "paid", paid_at: "2026-12-10 11:00:00" }, { own: sameDay })).toBeNull();
  });

  it("is the latest date among a bundle and its children", async () => {
    const paid = { status: "paid", paid_at: ISO_EARLY };
    expect(await dateFor(paid, { own: null, children: ["2026-12-12T09:00:00.000Z", ISO_LATE, null] })).toBe(ISO_LATE);
  });
});
