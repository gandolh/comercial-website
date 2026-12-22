import { afterEach, describe, expect, it } from "vitest";
import { existsSync, readdirSync } from "node:fs";
import { request } from "node:http";
import type { AddressInfo } from "node:net";
import path from "node:path";
import { startTestApp } from "./testing/test-app.js";

type TestApp = Awaited<ReturnType<typeof startTestApp>>;

const LIMIT = 100_000;
const BOUNDARY = "----mercatus-upload";

const head = (filename: string, mime: string) =>
  `--${BOUNDARY}\r\nContent-Disposition: form-data; name="file"; filename="${filename}"\r\nContent-Type: ${mime}\r\n\r\n`;

const ROUTES = [
  { name: "a listing's file", url: "/listings/shop/assets", file: "a.zip", mime: "application/zip" },
  { name: "a listing's picture", url: "/listings/shop/images", file: "a.png", mime: "image/png" },
  { name: "the profile picture", url: "/users/me/avatar", file: "a.png", mime: "image/png" },
];

/** Every file under a folder, however deep. */
function filesIn(dir: string): string[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => path.join(entry.parentPath, entry.name));
}

let t: TestApp;
afterEach(async () => {
  await t?.app.close();
});

async function shop() {
  t = await startTestApp({}, null, { maxUploadBytes: LIMIT });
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
}

const stored = () => [...filesIn(t.config.assetsDir), ...filesIn(t.config.uploadsDir)];

async function rows() {
  const assets = await t.ctx.db.selectFrom("listing_assets").select("id").execute();
  const images = await t.ctx.db.selectFrom("listing_images").select("id").execute();
  const users = await t.ctx.db.selectFrom("users").select("avatar_url").where("avatar_url", "is not", null).execute();
  return assets.length + images.length + users.length;
}

function upload(route: (typeof ROUTES)[number], bytes: number) {
  return t.app.inject({
    method: "POST",
    url: route.url,
    headers: { ...t.bearer("seller"), "content-type": `multipart/form-data; boundary=${BOUNDARY}` },
    payload: `${head(route.file, route.mime)}${"x".repeat(bytes)}\r\n--${BOUNDARY}--\r\n`,
  });
}

describe.each(ROUTES)("uploading $name", (route) => {
  it("keeps a file of exactly the limit", async () => {
    await shop();
    expect((await upload(route, LIMIT)).statusCode).toBe(200);
    expect(stored()).toHaveLength(1);
    expect(await rows()).toBe(1);
  });

  it("refuses a file over the limit and keeps nothing of it", async () => {
    await shop();
    const res = await upload(route, 3 * LIMIT);
    expect([res.statusCode, res.json()]).toEqual([413, { error: "Fișierul depășește 500 MB" }]);
    expect(stored()).toEqual([]);
    expect(await rows()).toBe(0);
  });

  it("keeps nothing of an upload that breaks off", async () => {
    await shop();
    await t.app.listen({ host: "127.0.0.1", port: 0 });
    const { port } = t.app.server.address() as AddressInfo;
    const sending = request({
      host: "127.0.0.1",
      port,
      method: "POST",
      path: route.url,
      headers: {
        ...t.bearer("seller"),
        "content-type": `multipart/form-data; boundary=${BOUNDARY}`,
        "content-length": "50000",
      },
    });
    sending.on("error", () => {});
    sending.write(head(route.file, route.mime) + "x".repeat(20_000));
    await expect.poll(stored, { timeout: 5000 }).toHaveLength(1);
    sending.destroy();
    await expect.poll(stored, { timeout: 5000 }).toEqual([]);
    expect(await rows()).toBe(0);
  });
});

it("keeps ten pictures when more arrive at once, and no file of the refused ones", async () => {
  await shop();
  await t.ctx.db
    .insertInto("listing_images")
    .values(Array.from({ length: 8 }, (_, i) => ({ listing_id: "shop", s3_key: `old-${i}.png`, position: i })))
    .execute();
  const route = { name: "", url: "/listings/shop/images", file: "a.png", mime: "image/png" };
  const answers = await Promise.all([1, 2, 3, 4].map(() => upload(route, 100)));
  expect(answers.map((res) => res.statusCode).sort()).toEqual([200, 200, 422, 422]);
  expect(await rows()).toBe(10);
  expect(stored()).toHaveLength(2);
});
