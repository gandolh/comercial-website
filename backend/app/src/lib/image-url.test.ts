import { describe, expect, it } from "vitest";
import { startTestApp } from "../testing/test-app.js";
import { imageUrl } from "./image-url.js";

describe("imageUrl", () => {
  it.each([
    [null, "https://api.example.test", null],
    ["", "https://api.example.test", null],
    ["avatars/u1.png", "https://api.example.test", "https://api.example.test/uploads/avatars/u1.png"],
    ["/avatars/u1.png", "https://api.example.test", "https://api.example.test/uploads/avatars/u1.png"],
    ["avatars/u1.png", "https://api.example.test/", "https://api.example.test/uploads/avatars/u1.png"],
    ["/avatars/u1.png", "https://api.example.test/", "https://api.example.test/uploads/avatars/u1.png"],
    ["avatars/u1.png", "https://example.test/api", "https://example.test/api/uploads/avatars/u1.png"],
    ["http://pictures.example.test/u1.png", "https://api.example.test", "http://pictures.example.test/u1.png"],
    ["https://pictures.example.test/u1.png", "https://api.example.test", "https://pictures.example.test/u1.png"],
  ])("the key %j on a server at %s", (key, publicBaseUrl, address) => {
    expect(imageUrl(key, publicBaseUrl)).toBe(address);
  });
});

describe("the address of a picture in the replies", () => {
  it("starts at the API's own address, and a changed profile picture is stored with it", async () => {
    const t = await startTestApp({
      publicBaseUrl: "https://example.test/api/",
      frontendBaseUrl: "https://example.test/site",
    });
    await t.ctx.db
      .insertInto("users")
      .values([
        { id: "seller", email: "seller@test.ro", password_hash: "x", avatar_url: "avatars/seller.png" },
        { id: "buyer", email: "buyer@test.ro", password_hash: "x" },
      ])
      .execute();
    await t.ctx.db
      .insertInto("listings")
      .values({
        id: "l1",
        user_id: "seller",
        title: "Pensule acuarelă",
        description: "Treizeci de pensule de acuarelă",
        category: "grafica",
        active: 1,
        expires_at: new Date(Date.now() + 86_400_000).toISOString(),
      })
      .execute();
    await t.ctx.db
      .insertInto("listing_images")
      .values({ id: "i1", listing_id: "l1", s3_key: "listings/l1/cover.png", position: 0 })
      .execute();
    await t.ctx.db.insertInto("favorites").values({ user_id: "buyer", listing_id: "l1" }).execute();
    await t.ctx.db
      .insertInto("conversations")
      .values({ id: "c1", listing_id: "l1", buyer_id: "buyer", seller_id: "seller" })
      .execute();
    const headers = t.bearer("buyer");
    const get = async (url: string) => (await t.app.inject({ method: "GET", url, headers })).json();
    const cover = "https://example.test/api/uploads/listings/l1/cover.png";
    const sellersPicture = "https://example.test/api/uploads/avatars/seller.png";

    expect(await get("/listings/l1")).toMatchObject({
      images: [{ url: cover }],
      seller: { avatar_url: sellersPicture },
    });
    expect(await get("/listings")).toMatchObject({ listings: [{ id: "l1", cover_url: cover }] });
    expect(await get("/users/seller/listings")).toMatchObject([{ id: "l1", cover_url: cover }]);
    expect(await get("/me/favorites")).toMatchObject([{ id: "l1", cover_url: cover }]);
    expect(await get("/conversations")).toMatchObject([
      { listing: { cover_url: cover }, counterparty: { avatar_url: sellersPicture } },
    ]);

    const changed = await t.app.inject({
      method: "PATCH",
      url: "/users/me",
      headers,
      payload: { avatar_s3_key: "avatars/buyer.png" },
    });
    expect(changed.json()).toMatchObject({ avatar_url: "https://example.test/api/uploads/avatars/buyer.png" });
    expect(await t.ctx.db.selectFrom("users").select(["id", "avatar_url"]).orderBy("id").execute()).toEqual([
      { id: "buyer", avatar_url: "https://example.test/api/uploads/avatars/buyer.png" },
      { id: "seller", avatar_url: "avatars/seller.png" },
    ]);
    await t.app.close();
  });
});
