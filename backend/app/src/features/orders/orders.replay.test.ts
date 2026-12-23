import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { startTestApp } from "../../testing/test-app.js";
import { FakePaymentProvider } from "./service.js";

// The paths of .claude/skills/verify-orders/Orders.tla on the real routes, one describe for each config it names.
// `it.fails` marks an open finding: once its brief is built the test turns red, and the `.fails` goes. Each path is
// walked in `beforeAll`, so a path that breaks half-way fails the suite and doesn't pass for the finding.

type Shop = Awaited<ReturnType<typeof openShop>>;
type Method = "GET" | "POST" | "PATCH" | "DELETE";
interface Checkout {
  order: { id: string };
  already_paid: boolean;
}

async function openShop(files = 1) {
  const t = await startTestApp();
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
      id: "pack",
      user_id: "seller",
      title: "Pachet plătit",
      description: "Un pachet de test plătit",
      price_ron: 49,
      category: "grafica",
      expires_at: new Date(Date.now() + 86400_000).toISOString(),
      active: 1,
    })
    .execute();
  mkdirSync(path.join(t.config.assetsDir, "listings/pack/assets"), { recursive: true });
  for (let position = 0; position < files; position++) {
    const key = `listings/pack/assets/${position}.zip`;
    writeFileSync(path.join(t.config.assetsDir, key), "paid");
    await t.ctx.db
      .insertInto("listing_assets")
      .values({
        id: `file${position}`,
        listing_id: "pack",
        s3_key: key,
        original_filename: `${position}.zip`,
        content_type: "application/zip",
        file_size_bytes: 4,
        position,
      })
      .execute();
  }

  const send = (who: "buyer" | "seller", method: Method, url: string, payload?: object) =>
    t.app.inject({ method, url, headers: t.bearer(who), ...(payload && { payload }) });
  const read = async <T>(who: "buyer" | "seller", method: Method, url: string, payload?: object): Promise<T> => {
    const answer = await send(who, method, url, payload);
    if (answer.statusCode >= 300) throw new Error(`${method} ${url}: ${answer.statusCode} ${answer.body}`);
    return answer.json<T>();
  };

  return {
    pressBuy: () => read<Checkout>("buyer", "POST", "/orders", { listing_id: "pack" }),
    pressBuyAndFail: async () => (await send("buyer", "POST", "/orders", { listing_id: "pack" })).statusCode,
    pay: (orderId: string) => read("buyer", "POST", `/orders/${orderId}/mark-paid`),
    orders: () =>
      t.ctx.db
        .selectFrom("orders")
        .select(["status", "amount_ron", "platform_fee_ron", "seller_net_ron"])
        .where("listing_id", "=", "pack")
        .execute(),
    files: async () => (await read<unknown[]>("buyer", "GET", "/listings/pack/assets")).length,
    download: async () => (await send("buyer", "GET", "/listings/pack/assets/file0/download")).statusCode,
    setPrice: (price_ron: number) => read("seller", "PATCH", "/listings/pack", { price_ron }),
    pause: () => read("seller", "POST", "/listings/pack/deactivate"),
    remove: () => read("seller", "DELETE", "/listings/pack"),
    // Refused or not, the finding is what is left afterwards.
    dropFile: (id: string) => send("seller", "DELETE", `/listings/pack/assets/${id}`),
    expire: () =>
      t.ctx.db
        .updateTable("listings")
        .set({ expires_at: new Date(Date.now() - 1000).toISOString() })
        .where("id", "=", "pack")
        .execute(),
    payOut: async (request: string) =>
      (await send("seller", "POST", "/me/payouts", { request_id: `request-${request}` })).statusCode,
    balance: async () => (await read<{ balance_ron: number }>("seller", "GET", "/me/earnings")).balance_ron,
    close: () => t.app.close(),
  };
}

/** The next createCheckout waits, as with a provider on the network, until the test makes it fail. */
function nextCheckoutHangs() {
  let fail = () => {};
  const asked = new Promise<void>((isAsked) => {
    vi.spyOn(FakePaymentProvider.prototype, "createCheckout").mockImplementationOnce(() => {
      isAsked();
      return new Promise((_, reject) => {
        fail = () => reject(new Error("the provider does not answer"));
      });
    });
  });
  return { asked, fail: () => fail() };
}

/** Tab B presses Buy on the order that waits in tab A. Tab A pays it, and then tab B's checkout fails. */
async function paidWhileAnotherCheckoutFails(shop: Shop, afterPaying = async () => {}) {
  const tabA = await shop.pressBuy();
  const checkout = nextCheckoutHangs();
  const tabB = shop.pressBuyAndFail();
  await checkout.asked;
  await shop.pay(tabA.order.id);
  expect(await shop.download()).toBe(200);
  await afterPaying();
  checkout.fail();
  expect(await tabB).toBe(500);
}

describe("today: a checkout fails after another tab has paid the same order", () => {
  let shop: Shop;
  let status: string | undefined;
  let download: number;
  beforeAll(async () => {
    shop = await openShop();
    await paidWhileAnotherCheckoutFails(shop);
    status = (await shop.orders())[0]?.status;
    download = await shop.download();
  });
  afterAll(() => shop.close());

  it.fails("the paid order stays paid", () => {
    expect(status).toBe("paid");
  });
  it.fails("the buyer still downloads", () => {
    expect(download).toBe(200);
  });
});

describe("today-second-order: the same, and the buyer presses Buy again", () => {
  let shop: Shop;
  let again: Checkout;
  beforeAll(async () => {
    shop = await openShop();
    await paidWhileAnotherCheckoutFails(shop);
    again = await shop.pressBuy();
  });
  afterAll(() => shop.close());

  it.fails("nobody asks for a second payment", () => {
    expect(again.already_paid).toBe(true);
  });
});

describe("today-payout: the same, with a payout before the checkout fails", () => {
  let shop: Shop;
  let balance: number;
  beforeAll(async () => {
    shop = await openShop();
    await paidWhileAnotherCheckoutFails(shop, async () => {
      expect(await shop.payOut("one")).toBe(201);
    });
    balance = await shop.balance();
  });
  afterAll(() => shop.close());

  it.fails("the payout holds paid orders only, so the balance is 0", () => {
    expect(balance).toBe(0);
  });
});

describe("half-waiting-fails: a checkout fails before tab A pays, and Buy is pressed again", () => {
  let shop: Shop;
  let paid: number;
  beforeAll(async () => {
    shop = await openShop();
    const tabA = await shop.pressBuy();
    const checkout = nextCheckoutHangs();
    const tabB = shop.pressBuyAndFail();
    await checkout.asked;
    checkout.fail();
    expect(await tabB).toBe(500);
    const again = await shop.pressBuy();
    await shop.pay(tabA.order.id);
    await shop.pay(again.order.id);
    paid = (await shop.orders()).filter((order) => order.status === "paid").length;
  });
  afterAll(() => shop.close());

  it.fails("the buyer pays for one order", () => {
    expect(paid).toBe(1);
  });
});

describe("today-paused: the seller pauses a sold listing and deletes its file", () => {
  let shop: Shop;
  let files: number;
  beforeAll(async () => {
    shop = await openShop();
    await shop.pay((await shop.pressBuy()).order.id);
    await shop.pause();
    await shop.dropFile("file0");
    files = await shop.files();
  });
  afterAll(() => shop.close());

  it.fails("the buyer has a file to download", () => {
    expect(files).toBeGreaterThan(0);
  });
});

describe("today-two-files: the seller deletes both files of a sold listing at once", () => {
  let shop: Shop;
  let files: number;
  beforeAll(async () => {
    shop = await openShop(2);
    await shop.pay((await shop.pressBuy()).order.id);
    await Promise.all([shop.dropFile("file0"), shop.dropFile("file1")]);
    files = await shop.files();
  });
  afterAll(() => shop.close());

  it.fails("the buyer has a file to download", () => {
    expect(files).toBeGreaterThan(0);
  });
});

// These break as soon as something waits between two statements of the route: another request then gets in.
describe("what holds today", () => {
  let shop: Shop;
  beforeEach(async () => {
    shop = await openShop();
  });
  afterEach(() => shop.close());

  it("orders-in-steps: Buy pressed in two tabs at once makes one order", async () => {
    const [tabA, tabB] = await Promise.all([shop.pressBuy(), shop.pressBuy()]);
    expect(tabB.order.id).toBe(tabA.order.id);
    expect(await shop.orders()).toHaveLength(1);
  });

  it("mark-paid-in-steps: an order paid while Buy is pressed at a new price has its fee from its own amount", async () => {
    const waiting = await shop.pressBuy();
    await shop.setPrice(80);
    await Promise.all([shop.pay(waiting.order.id), shop.pressBuy()]);
    const [order] = await shop.orders();
    // 2.5% of 49 is 1.23, and of 80 it is 2.
    expect([
      [49, 1.23, 47.77],
      [80, 2, 78],
    ]).toContainEqual([order?.amount_ron, order?.platform_fee_ron, order?.seller_net_ron]);
  });

  it("payout-in-steps: two payout requests at once pay the balance out once", async () => {
    await shop.pay((await shop.pressBuy()).order.id);
    const answers = await Promise.all([shop.payOut("one"), shop.payOut("two")]);
    expect(answers.sort()).toEqual([201, 422]);
    expect(await shop.balance()).toBe(0);
  });

  it("today-listing: the buyer downloads from an expired, a paused and a deleted listing", async () => {
    await shop.pay((await shop.pressBuy()).order.id);
    await shop.expire();
    expect(await shop.download()).toBe(200);
    await shop.pause();
    expect(await shop.download()).toBe(200);
    await shop.remove();
    expect(await shop.download()).toBe(200);
  });
});
