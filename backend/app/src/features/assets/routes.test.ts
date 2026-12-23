import { describe, it, expect, afterEach } from "vitest";
import { existsSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { buildApp } from "../../app.js";
import { startTestApp } from "../../testing/test-app.js";

type TestApp = Awaited<ReturnType<typeof startTestApp>>;

function multipart(filename: string, mime: string, content: string) {
  const boundary = "----piataro-test";
  const payload = `--${boundary}\r\nContent-Disposition: form-data; name="file"; filename="${filename}"\r\nContent-Type: ${mime}\r\n\r\n${content}\r\n--${boundary}--\r\n`;
  return { payload, contentType: `multipart/form-data; boundary=${boundary}` };
}

async function paidListingWithAsset(t: TestApp) {
  const db = t.ctx.db;
  await db
    .insertInto("users")
    .values([
      { id: "seller", email: "seller@test.ro", password_hash: "x", email_verified: 1 },
      { id: "buyer", email: "buyer@test.ro", password_hash: "x", email_verified: 1 },
    ])
    .execute();
  const expires = new Date(Date.now() + 30 * 86400_000).toISOString();
  await db
    .insertInto("listings")
    .values({
      id: "paid",
      user_id: "seller",
      title: "Pachet plătit",
      description: "Un pachet de test plătit",
      price_ron: 49,
      category: "grafica",
      expires_at: expires,
      active: 1,
    })
    .execute();
  const key = "listings/paid/assets/pack.zip";
  await db
    .insertInto("listing_assets")
    .values({
      id: "a1",
      listing_id: "paid",
      s3_key: key,
      original_filename: "pack.zip",
      content_type: "application/zip",
      file_size_bytes: 4,
      position: 0,
    })
    .execute();
  mkdirSync(path.join(t.config.assetsDir, "listings", "paid", "assets"), { recursive: true });
  writeFileSync(path.join(t.config.assetsDir, key), "paid");
  return key;
}

describe("paid files", () => {
  let t: TestApp;
  afterEach(async () => {
    await t?.app.close();
  });

  it("are not reachable through the public /uploads/ path", async () => {
    t = await startTestApp();
    const key = await paidListingWithAsset(t);
    const res = await t.app.inject({ method: "GET", url: `/uploads/${key}` });
    expect(res.statusCode).toBe(404);
  });

  it("download only with a paid order", async () => {
    t = await startTestApp();
    await paidListingWithAsset(t);
    const refused = await t.app.inject({
      method: "GET",
      url: "/listings/paid/assets/a1/download",
      headers: t.bearer("buyer"),
    });
    expect(refused.statusCode).toBe(403);

    await t.ctx.db
      .insertInto("orders")
      .values({
        buyer_user_id: "buyer",
        listing_id: "paid",
        seller_user_id: "seller",
        amount_ron: 49,
        status: "paid",
        provider: "fake",
      })
      .execute();
    const served = await t.app.inject({
      method: "GET",
      url: "/listings/paid/assets/a1/download",
      headers: t.bearer("buyer"),
    });
    expect(served.statusCode).toBe(200);
    expect(served.body).toBe("paid");
  });
});

describe("a download's name and count", () => {
  let t: TestApp;
  afterEach(async () => {
    await t?.app.close();
  });

  const download = () =>
    t.app.inject({ method: "GET", url: "/listings/paid/assets/a1/download", headers: t.bearer("seller") });
  const counted = async () =>
    (await t.ctx.db.selectFrom("listings").select("download_count").where("id", "=", "paid").executeTakeFirstOrThrow())
      .download_count;

  it.each([
    [
      'șablon "final".zip',
      `attachment; filename="sablon \\"final\\".zip"; filename*=UTF-8''%C8%99ablon%20%22final%22.zip`,
    ],
    [
      "Țară în câmp\\1.zip",
      `attachment; filename="Tara in camp\\\\1.zip"; filename*=UTF-8''%C8%9Aar%C4%83%20%C3%AEn%20c%C3%A2mp%5C1.zip`,
    ],
    ["Ω (it's *).zip", `attachment; filename="_ (it's *).zip"; filename*=UTF-8''%CE%A9%20%28it%27s%20%2A%29.zip`],
  ])("serves %s with a plain name and the whole one", async (name, header) => {
    t = await startTestApp();
    await paidListingWithAsset(t);
    await t.ctx.db.updateTable("listing_assets").set({ original_filename: name }).where("id", "=", "a1").execute();
    const res = await download();
    expect([res.statusCode, res.headers["content-disposition"], res.body]).toEqual([200, header, "paid"]);
    expect(await counted()).toBe(1);
  });

  it("counts nothing when the file is gone", async () => {
    t = await startTestApp();
    const key = await paidListingWithAsset(t);
    rmSync(path.join(t.config.assetsDir, key));
    expect((await download()).statusCode).toBe(404);
    expect(await counted()).toBe(0);
  });
});

describe("the listing detail's can_download", () => {
  let t: TestApp;
  afterEach(async () => {
    await t?.app.close();
  });

  it("is true only where the download route would serve the file", async () => {
    t = await startTestApp();
    await paidListingWithAsset(t);
    const flag = async (headers: Record<string, string>) =>
      (await t.app.inject({ method: "GET", url: "/listings/paid", headers })).json<{ can_download: boolean }>()
        .can_download;

    expect(await flag({})).toBe(false);
    expect(await flag(t.bearer("buyer"))).toBe(false);
    expect(await flag(t.bearer("seller"))).toBe(true);

    await t.ctx.db
      .insertInto("orders")
      .values({
        buyer_user_id: "buyer",
        listing_id: "paid",
        seller_user_id: "seller",
        amount_ron: 49,
        status: "paid",
        provider: "fake",
      })
      .execute();
    expect(await flag(t.bearer("buyer"))).toBe(true);
  });
});

describe("the asset upload's reply", () => {
  it("has no storage key", async () => {
    const t = await startTestApp();
    await paidListingWithAsset(t);
    const { payload, contentType } = multipart("extra.zip", "application/zip", "data");
    const res = await t.app.inject({
      method: "POST",
      url: "/listings/paid/assets",
      headers: { ...t.bearer("seller"), "content-type": contentType },
      payload,
    });
    expect(res.statusCode).toBe(200);
    expect(res.json()).not.toHaveProperty("s3_key");
    expect(res.json()).toMatchObject({ listing_id: "paid", original_filename: "extra.zip" });
    await t.app.close();
  });
});

describe("a seller replacing the files", () => {
  let t: TestApp;
  afterEach(async () => {
    await t?.app.close();
  });

  const upload = (filename: string, content: string, listingId = "paid") => {
    const { payload, contentType } = multipart(filename, "application/octet-stream", content);
    return t.app.inject({
      method: "POST",
      url: `/listings/${listingId}/assets`,
      headers: { ...t.bearer("seller"), "content-type": contentType },
      payload,
    });
  };
  const remove = (assetId: string) =>
    t.app.inject({ method: "DELETE", url: `/listings/paid/assets/${assetId}`, headers: t.bearer("seller") });
  const listingRow = () =>
    t.ctx.db
      .selectFrom("listings")
      .select(["files_updated_at", "file_format", "file_size_bytes"])
      .where("id", "=", "paid")
      .executeTakeFirstOrThrow();

  it("reaches a buyer who paid before the change, and the order says when", async () => {
    t = await startTestApp();
    await paidListingWithAsset(t);
    await t.ctx.db
      .insertInto("orders")
      .values({
        buyer_user_id: "buyer",
        listing_id: "paid",
        seller_user_id: "seller",
        amount_ron: 49,
        status: "paid",
        paid_at: new Date(Date.now() - 86400_000).toISOString(),
        provider: "fake",
      })
      .execute();
    const orderDate = async () =>
      (await t.app.inject({ method: "GET", url: "/orders", headers: t.bearer("buyer") })).json<
        { files_updated_at: string | null }[]
      >()[0]?.files_updated_at;
    expect(await orderDate()).toBeNull();

    const added = await upload("pack-v2.psd", "new bytes");
    expect(added.statusCode).toBe(200);
    expect((await remove("a1")).statusCode).toBe(200);

    const files = (
      await t.app.inject({ method: "GET", url: "/listings/paid/assets", headers: t.bearer("buyer") })
    ).json<{ id: string; original_filename: string }[]>();
    expect(files.map((file) => file.original_filename)).toEqual(["pack-v2.psd"]);
    const served = await t.app.inject({
      method: "GET",
      url: `/listings/paid/assets/${files[0]?.id}/download`,
      headers: t.bearer("buyer"),
    });
    expect([served.statusCode, served.body]).toEqual([200, "new bytes"]);
    expect(await orderDate()).toBe((await listingRow()).files_updated_at);
  });

  it("stamps the listing on an upload and on a delete, and never before", async () => {
    t = await startTestApp();
    await paidListingWithAsset(t);
    expect((await listingRow()).files_updated_at).toBeNull();

    await upload("second.zip", "more");
    const afterUpload = (await listingRow()).files_updated_at;
    expect(afterUpload).toMatch(/^\d{4}-\d\d-\d\dT.+Z$/);

    await t.ctx.db.updateTable("listings").set({ files_updated_at: null }).where("id", "=", "paid").execute();
    await remove("a1");
    expect((await listingRow()).files_updated_at).toMatch(/^\d{4}-\d\d-\d\dT.+Z$/);
  });

  it("describes the file that is first now, not the one deleted", async () => {
    t = await startTestApp();
    await paidListingWithAsset(t);
    await t.ctx.db
      .updateTable("listings")
      .set({ file_format: "zip", file_size_bytes: 4 })
      .where("id", "=", "paid")
      .execute();
    await upload("pack-v2.psd", "new bytes");
    expect(await listingRow()).toMatchObject({ file_format: "zip", file_size_bytes: 4 });
    await remove("a1");
    expect(await listingRow()).toMatchObject({ file_format: "psd", file_size_bytes: 9 });
  });

  it("keeps the last file of an active listing, and lets an inactive one be emptied", async () => {
    t = await startTestApp();
    await paidListingWithAsset(t);
    const refused = await remove("a1");
    expect([refused.statusCode, refused.json()]).toEqual([
      422,
      { error: "Un anunț publicat sau cumpărat are nevoie de cel puțin un fișier" },
    ]);
    const download = await t.app.inject({
      method: "GET",
      url: "/listings/paid/assets/a1/download",
      headers: t.bearer("seller"),
    });
    expect([download.statusCode, download.body]).toEqual([200, "paid"]);
    expect((await listingRow()).files_updated_at).toBeNull();

    await t.ctx.db.updateTable("listings").set({ active: 0 }).where("id", "=", "paid").execute();
    expect((await remove("a1")).statusCode).toBe(200);
  });
});

describe("a sold listing's last file", () => {
  let t: TestApp;
  afterEach(async () => {
    await t?.app.close();
  });

  const remove = (app: TestApp["app"], assetId: string) =>
    app.inject({ method: "DELETE", url: `/listings/paid/assets/${assetId}`, headers: t.bearer("seller") });
  const files = async () =>
    (await t.ctx.db.selectFrom("listing_assets").select("id").where("listing_id", "=", "paid").execute()).length;
  const pause = () => t.ctx.db.updateTable("listings").set({ active: 0 }).where("id", "=", "paid").execute();
  const order = (listingId: string, status: string) =>
    t.ctx.db
      .insertInto("orders")
      .values({
        buyer_user_id: "buyer",
        listing_id: listingId,
        seller_user_id: "seller",
        amount_ron: 49,
        status,
        provider: "fake",
      })
      .execute();

  it.each(["pending", "paid", "failed"])("stays on a paused listing with a %s order", async (status) => {
    t = await startTestApp();
    const key = await paidListingWithAsset(t);
    await pause();
    await order("paid", status);

    const refused = await remove(t.app, "a1");

    expect([refused.statusCode, refused.json()]).toEqual([
      422,
      { error: "Un anunț publicat sau cumpărat are nevoie de cel puțin un fișier" },
    ]);
    expect(await files()).toBe(1);
    expect(existsSync(path.join(t.config.assetsDir, key))).toBe(true);
  });

  it("stays on a paused listing that was sold inside a bundle", async () => {
    t = await startTestApp();
    await paidListingWithAsset(t);
    await pause();
    await t.ctx.db
      .insertInto("listings")
      .values({
        id: "bundle",
        user_id: "seller",
        title: "Pachet de pachete",
        description: "Un pachet de test cu altul în el",
        price_ron: 49,
        category: "grafica",
        expires_at: new Date(Date.now() + 86400_000).toISOString(),
        is_bundle: 1,
      })
      .execute();
    await order("bundle", "paid");
    const { id } = await t.ctx.db.selectFrom("orders").select("id").executeTakeFirstOrThrow();
    await t.ctx.db.insertInto("order_items").values({ order_id: id, listing_id: "paid", position: 0 }).execute();

    expect((await remove(t.app, "a1")).statusCode).toBe(422);
    expect(await files()).toBe(1);
  });

  it("leaves the disk with its row when another file stays", async () => {
    t = await startTestApp();
    const key = await paidListingWithAsset(t);
    await order("paid", "paid");
    await addSecondFile();

    expect((await remove(t.app, "a1")).statusCode).toBe(200);
    expect(await files()).toBe(1);
    expect(existsSync(path.join(t.config.assetsDir, key))).toBe(false);
  });

  it("stays when two connections delete the two files at once", async () => {
    t = await startTestApp();
    await paidListingWithAsset(t);
    await addSecondFile();
    const { app: other } = await buildApp(t.config, { ward: null });
    await other.ready();

    const answers = await Promise.all([remove(t.app, "a1"), remove(other, "a2")]);

    expect(answers.map((answer) => answer.statusCode).sort()).toEqual([200, 422]);
    expect(await files()).toBe(1);
    await other.close();
  });

  function addSecondFile() {
    return t.ctx.db
      .insertInto("listing_assets")
      .values({
        id: "a2",
        listing_id: "paid",
        s3_key: "listings/paid/assets/second.zip",
        original_filename: "second.zip",
        content_type: "application/zip",
        file_size_bytes: 4,
        position: 1,
      })
      .execute();
  }
});
