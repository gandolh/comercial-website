import { afterEach, describe, expect, it } from "vitest";
import { z } from "zod";
import { buildApp } from "./app.js";
import { startTestApp } from "./testing/test-app.js";

interface Line {
  msg: string;
  req?: Record<string, unknown>;
}

let t: Awaited<ReturnType<typeof startTestApp>>;
let lines: string[] = [];

const logged = (msg: string): Line[] =>
  lines.map((line) => JSON.parse(line) as Line).filter((line) => line.msg === msg);
const loggedUrls = () => logged("incoming request").map((line) => line.req?.["url"]);
const logger = (level: string) => ({ level, stream: { write: (line: string) => void lines.push(line) } });

async function start(level = "info") {
  t = await startTestApp({}, null, { server: { logger: logger(level) } });
}

afterEach(async () => {
  await t.app.close();
  lines = [];
});

describe("the log", () => {
  it("has a search's method, path, caller, status and time, and nothing of what was typed", async () => {
    await start();
    const origin = await t.app.listen({ host: "127.0.0.1", port: 0 });
    lines = [];

    const res = await fetch(`${origin}/listings?q=wombat%20letters&category=grafica`, {
      headers: { "accept-version": "1.x" },
    });

    expect(res.status).toBe(200);
    await res.json();
    expect(logged("incoming request")).toMatchObject([{ time: expect.any(Number) as number }]);
    expect(logged("incoming request")[0]?.req).toEqual({
      method: "GET",
      url: "/listings",
      version: "1.x",
      host: new URL(origin).host,
      remoteAddress: "127.0.0.1",
      remotePort: expect.any(Number) as number,
    });
    await expect
      .poll(() => logged("request completed"))
      .toMatchObject([{ res: { statusCode: 200 }, responseTime: expect.any(Number) as number }]);
    expect(lines.join("")).not.toMatch(/wombat|letters|grafica|\?/i);
  });

  it.each([
    { path: "/listings", refused: "price_min=wombat" },
    { path: "/listings/suggest", refused: "limit=wombat" },
  ])("has nothing typed from $path, answered, refused or ended in a 500", async ({ path, refused }) => {
    await start();
    const get = async (query: string) => (await t.app.inject({ method: "GET", url: `${path}?${query}` })).statusCode;
    expect(await get("q=wombat")).toBe(200);
    expect(await get(`q=${encodeURIComponent('"wombat* AND (title:wombat')}`)).toBe(200);
    expect(await get(`q=wombat&${refused}`)).toBe(422);
    await t.ctx.db.destroy();
    expect(await get("q=wombat")).toBe(500);
    expect(loggedUrls()).toEqual([path, path, path, path]);
    expect(logged("unhandled error")).toMatchObject([{ level: 50, err: { message: expect.any(String) as string } }]);
    expect(lines.join("")).not.toMatch(/wombat|\?/);
  });

  it("has nothing typed from an address with no route, or the one-time code of the way back from Ward", async () => {
    await start();
    const nowhere = await t.app.inject({ method: "GET", url: "/nowhere?q=wombat" });
    const back = await t.app.inject({ method: "GET", url: "/auth/ward/callback?code=wombat&state=wombat" });
    expect([nowhere.statusCode, back.statusCode]).toEqual([404, 404]);
    expect(loggedUrls()).toEqual(["/nowhere", "/auth/ward/callback"]);
    expect(lines.join("")).not.toMatch(/wombat|\?/);
  });

  it("names the route of a reply that fails its schema, and neither the address nor the reply's own text", async () => {
    t = await startTestApp();
    const { app } = await buildApp(t.config, { ward: null, server: { logger: logger("info") } });
    app.get("/wrong/:name", { schema: { response: { 200: z.object({ count: z.number() }) } } }, async () => ({
      count: "wombat in the reply",
    }));
    const res = await app.inject({ method: "GET", url: "/wrong/one?q=wombat" });
    await app.close();
    expect(res.statusCode).toBe(500);
    expect(logged("the reply doesn't match its response schema")).toMatchObject([
      { method: "GET", url: "/wrong/:name", code: "FST_ERR_RESPONSE_SERIALIZATION" },
    ]);
    expect(lines.join("")).not.toMatch(/wombat|\?/);
  });

  it("keeps the level it is given", async () => {
    await start("error");
    expect((await t.app.inject({ method: "GET", url: "/listings?q=wombat" })).statusCode).toBe(200);
    expect(lines).toEqual([]);
    await t.ctx.db.destroy();
    expect((await t.app.inject({ method: "GET", url: "/listings?q=wombat" })).statusCode).toBe(500);
    expect(logged("unhandled error")).toHaveLength(1);
  });
});
