import { subscribe } from "node:diagnostics_channel";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { FastifyInstance, InjectOptions, RouteOptions } from "fastify";
import { sql } from "kysely";
import { startTestApp } from "../testing/test-app.js";

/** Every route the app registers, as "METHOD /url". */
const registered: string[] = [];
subscribe("fastify.initialization", (message) => {
  (message as { fastify: FastifyInstance }).fastify.addHook("onRoute", (route: RouteOptions) => {
    for (const method of [route.method].flat()) registered.push(`${method} ${route.url}`);
  });
});

const BOUNDARY = "----ownership";
const upload = (filename: string, type: string): Pick<InjectOptions, "headers" | "payload"> => ({
  headers: { "content-type": `multipart/form-data; boundary=${BOUNDARY}` },
  payload: `--${BOUNDARY}\r\nContent-Disposition: form-data; name="file"; filename="${filename}"\r\nContent-Type: ${type}\r\n\r\nbytes\r\n--${BOUNDARY}--\r\n`,
});

interface Ids {
  listing: string;
  other: string;
  image: string;
  asset: string;
  conversation: string;
}

interface Line {
  method: "GET" | "POST" | "PATCH" | "DELETE";
  route: string;
  request?: (ids: Ids) => Pick<InjectOptions, "headers" | "payload">;
  may: "the seller" | "the buyer or the seller";
}

const TABLE: Line[] = [
  { method: "PATCH", route: "/listings/:id", request: () => ({ payload: { title: "Alt titlu" } }), may: "the seller" },
  { method: "DELETE", route: "/listings/:id", may: "the seller" },
  { method: "POST", route: "/listings/:id/publish", may: "the seller" },
  { method: "POST", route: "/listings/:id/renew", may: "the seller" },
  { method: "POST", route: "/listings/:id/deactivate", may: "the seller" },
  { method: "POST", route: "/listings/:id/activate", may: "the seller" },
  { method: "POST", route: "/listings/:id/images", request: () => upload("a.png", "image/png"), may: "the seller" },
  {
    method: "PATCH",
    route: "/listings/:id/images/reorder",
    request: (ids) => ({ payload: { order: [ids.image] } }),
    may: "the seller",
  },
  { method: "DELETE", route: "/listings/:id/images/:image_id", may: "the seller" },
  {
    method: "POST",
    route: "/listings/:id/assets",
    request: () => upload("b.zip", "application/zip"),
    may: "the seller",
  },
  { method: "DELETE", route: "/listings/:id/assets/:asset_id", may: "the seller" },
  {
    method: "POST",
    route: "/listings/:id/bundle-items",
    request: (ids) => ({ payload: { child_listing_ids: [ids.other] } }),
    may: "the seller",
  },
  { method: "GET", route: "/conversations/:id", may: "the buyer or the seller" },
  { method: "GET", route: "/conversations/:id/messages", may: "the buyer or the seller" },
  {
    method: "POST",
    route: "/conversations/:id/messages",
    request: () => ({ payload: { body: "intrus" } }),
    may: "the buyer or the seller",
  },
  { method: "POST", route: "/conversations/:id/read", may: "the buyer or the seller" },
];

/** Changing routes under a listing that are not the seller's alone. */
const OPEN_TO_EVERY_ACCOUNT: Record<string, string> = {
  "POST /listings/:id/conversations": "anyone may write to a seller; the route refuses the seller themselves",
  "POST /listings/:id/reviews": "a buyer reviews what they bought; the route asks for a paid order",
  "DELETE /listings/:id/reviews/mine": "it deletes only the caller's own review",
};

const guarded = (route: string) => {
  const [method, url = ""] = route.split(" ");
  if (/^\/conversations\/:[^/]+/.test(url)) return method !== "HEAD" && method !== "OPTIONS";
  return /^\/listings\/:[^/]+/.test(url) && !["GET", "HEAD", "OPTIONS"].includes(method ?? "");
};

let t: Awaited<ReturnType<typeof startTestApp>>;
let ids: Ids;
let strangerId: string;

async function insert(statement: ReturnType<typeof sql<{ id: string }>>): Promise<string> {
  const { rows } = await statement.execute(t.ctx.db);
  return rows[0]?.id ?? "";
}

async function rows() {
  const tables = ["listings", "listing_images", "listing_assets", "bundle_items", "conversations", "messages"];
  return Promise.all(
    tables.map(async (table) => (await sql`SELECT * FROM ${sql.table(table)} ORDER BY 1`.execute(t.ctx.db)).rows),
  );
}

beforeAll(async () => {
  t = await startTestApp();
  // Verified, with a publishable listing: nothing but the ownership checks stands in the way.
  const user = (email: string) =>
    insert(
      sql`INSERT INTO users (email, password_hash, display_name, email_verified) VALUES (${email}, 'h', 'U', 1) RETURNING id`,
    );
  const seller = await user("seller@example.com");
  const buyer = await user("buyer@example.com");
  strangerId = await user("stranger@example.com");
  const expires = new Date(Date.now() + 10 * 24 * 60 * 60 * 1000).toISOString();
  const listing = (title: string) =>
    insert(sql`INSERT INTO listings (user_id, title, description, category, active, published_at, expires_at)
      VALUES (${seller}, ${title}, 'O descriere destul de lungă', 'software', 1, ${new Date().toISOString()}, ${expires}) RETURNING id`);
  const own = await listing("Al vânzătorului");
  const other = await listing("Al doilea");
  const image = await insert(sql`INSERT INTO listing_images (listing_id, s3_key, position)
    VALUES (${own}, 'listings/x/a.png', 0) RETURNING id`);
  const file = (name: string, position: number) =>
    insert(sql`INSERT INTO listing_assets (listing_id, s3_key, original_filename, file_size_bytes, content_type, position)
      VALUES (${own}, ${name}, ${name}, 1, 'application/zip', ${position}) RETURNING id`);
  const asset = await file("a.zip", 0);
  await file("c.zip", 1);
  const conversation = await insert(sql`INSERT INTO conversations (listing_id, buyer_id, seller_id)
    VALUES (${own}, ${buyer}, ${seller}) RETURNING id`);
  await insert(sql`INSERT INTO messages (conversation_id, sender_id, body)
    VALUES (${conversation}, ${buyer}, 'salut') RETURNING id`);
  ids = { listing: own, other, image, asset, conversation };
});

afterAll(async () => {
  await t.app.close();
});

describe("an account that is neither the seller nor part of the conversation", () => {
  it.each(TABLE)("$method $route answers 403 and changes nothing: only $may may", async (line) => {
    const id = line.route.startsWith("/conversations/") ? ids.conversation : ids.listing;
    const url = line.route.replace(":id", id).replace(":image_id", ids.image).replace(":asset_id", ids.asset);
    const extra = line.request?.(ids) ?? {};
    const before = await rows();

    const res = await t.app.inject({
      method: line.method,
      url,
      payload: extra.payload,
      headers: { ...extra.headers, ...t.bearer(strangerId) },
    });

    expect(res.statusCode, res.body).toBe(403);
    expect(await rows()).toEqual(before);
  });
});

describe("the table", () => {
  it("has a line for every route that changes a listing or reaches into a conversation", () => {
    const listed = [...TABLE.map((line) => `${line.method} ${line.route}`), ...Object.keys(OPEN_TO_EVERY_ACCOUNT)];
    expect(registered.filter(guarded).sort()).toEqual(listed.sort());
  });
});
