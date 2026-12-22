import { describe, expect, it } from "vitest";
import { mkdirSync, writeFileSync } from "node:fs";
import { get, type IncomingMessage } from "node:http";
import type { AddressInfo } from "node:net";
import path from "node:path";
import { SERVER_TIMEOUTS } from "./app.js";
import { startTestApp } from "./testing/test-app.js";

// More than the buffers between the two ends can hold, so the server has to wait for the reader.
const BYTES = 40 * 1024 * 1024;
const PAUSE_MS = 30_000;

/** Reads the answer, stops for `PAUSE_MS` at its first bytes, and says how many arrived before the end. */
function readWithAPause(res: IncomingMessage): Promise<number> {
  return new Promise((resolve) => {
    let received = 0;
    res.on("data", (chunk: Buffer) => {
      if (received === 0) {
        res.pause();
        setTimeout(() => res.resume(), PAUSE_MS);
      }
      received += chunk.length;
    });
    // A connection the server closed ends the answer too, short of its bytes.
    res.on("error", () => {});
    res.on("close", () => resolve(received));
  });
}

describe("a download under the server's own timeouts", () => {
  it("finishes after the reader stops for 30 seconds", { timeout: 90_000 }, async () => {
    const t = await startTestApp({}, null, { server: SERVER_TIMEOUTS });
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
        description: "Un anunț de test cu un fișier mare",
        price_ron: 10,
        category: "grafica",
        expires_at: new Date(Date.now() + 86400_000).toISOString(),
      })
      .execute();
    await t.ctx.db
      .insertInto("listing_assets")
      .values({
        id: "big",
        listing_id: "shop",
        s3_key: "big.zip",
        original_filename: "big.zip",
        content_type: "application/zip",
        file_size_bytes: BYTES,
        position: 0,
      })
      .execute();
    mkdirSync(t.config.assetsDir, { recursive: true });
    writeFileSync(path.join(t.config.assetsDir, "big.zip"), Buffer.alloc(BYTES));
    await t.app.listen({ host: "127.0.0.1", port: 0 });
    const { port } = t.app.server.address() as AddressInfo;

    const received = await new Promise<number>((resolve, reject) => {
      const url = `http://127.0.0.1:${port}/listings/shop/assets/big/download`;
      get(url, { headers: t.bearer("seller") }, (res) => resolve(readWithAPause(res))).on("error", reject);
    });
    expect(received).toBe(BYTES);
    await t.app.close();
  });
});
