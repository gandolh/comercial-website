import { describe, it, expect, afterEach } from "vitest";
import { CreateListingRequestSchema } from "./routes.js";
import { startTestApp } from "../../testing/test-app.js";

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
