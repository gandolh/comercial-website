import { describe, it, expect } from "vitest";
import { startTestApp } from "../testing/test-app.js";
import { appendImage } from "./images-store.js";

describe("two pictures uploaded at once", () => {
  it("take two positions", async () => {
    const t = await startTestApp();
    await t.ctx.db
      .insertInto("users")
      .values({ id: "seller", email: "seller@test.ro", password_hash: "x", email_verified: 1 })
      .execute();
    await t.ctx.db
      .insertInto("listings")
      .values({
        id: "shop",
        user_id: "seller",
        title: "Anunț de test",
        description: "Un anunț de test cu poze",
        price_ron: 10,
        category: "grafica",
        expires_at: new Date(Date.now() + 86400_000).toISOString(),
      })
      .execute();

    const both = await Promise.all(
      ["a.png", "b.png"].map((s3_key) => appendImage(t.ctx.db, { listing_id: "shop", s3_key })),
    );
    expect(both.map((image) => image.position).sort()).toEqual([0, 1]);
    await t.app.close();
  });
});
