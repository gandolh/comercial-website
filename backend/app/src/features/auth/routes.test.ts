import { describe, it, expect } from "vitest";
import { startTestApp } from "../../testing/test-app.js";
import { buildApp } from "../../app.js";
import { UsersAuthRepository } from "./store.js";
import { hashPassword } from "../../lib/tokens.js";

describe("the auth bodies' schemas", () => {
  it("answer a malformed login 422 with the schema's own message", async () => {
    const t = await startTestApp();
    const res = await t.app.inject({ method: "POST", url: "/auth/login", payload: { email: "", password: "x" } });
    expect([res.statusCode, res.json()]).toEqual([422, { error: "email is required" }]);
    await t.app.close();
  });

  it("answer a malformed phone code 422 before they ask for a session", async () => {
    const t = await startTestApp();
    for (const headers of [{}, t.bearer("someone")]) {
      const res = await t.app.inject({
        method: "POST",
        url: "/auth/phone/verify",
        headers,
        payload: { code: "12a456" },
      });
      expect([res.statusCode, res.json()]).toEqual([422, { error: "code must contain only digits" }]);
    }
    const signedOut = await t.app.inject({ method: "POST", url: "/auth/phone/verify", payload: { code: "654321" } });
    expect(signedOut.statusCode).toBe(401);
    await t.app.close();
  });
});

describe("Fastify's own 4xx through the whole app", () => {
  it("answers bad JSON 400 and an unknown route 404, in the { error } body, not 500", async () => {
    const t = await startTestApp();
    const bad = await t.app.inject({
      method: "POST",
      url: "/auth/login",
      headers: { "content-type": "application/json" },
      payload: "{{{",
    });
    expect([bad.statusCode, bad.json()]).toEqual([
      400,
      { error: "Body is not valid JSON but content-type is set to 'application/json'" },
    ]);
    const unknown = await t.app.inject({ method: "GET", url: "/nothing-here" });
    expect([unknown.statusCode, unknown.json()]).toEqual([404, { error: "not found" }]);
    await t.app.close();
  });
});

/** A signed-in person on an app whose log lines are kept, where the code arrives in place of an SMS. */
async function startPhoneApp() {
  const t = await startTestApp();
  await t.ctx.db
    .insertInto("users")
    .values({ id: "ana", email: "ana@test.ro", password_hash: "x", email_verified: 1 })
    .execute();
  const lines: string[] = [];
  const stream = { write: (line: string) => void lines.push(line) };
  const { app } = await buildApp(t.config, { ward: null, server: { logger: { level: "info", stream } } });
  const headers = t.bearer("ana");

  const ask = async () => {
    const res = await app.inject({
      method: "POST",
      url: "/auth/phone/request-code",
      headers,
      payload: { phone: "0712345987" },
    });
    expect(res.statusCode).toBe(200);
    const line = lines.filter((l) => l.includes("[PHONE]")).at(-1) ?? "";
    const code = /: (\d{6})"/.exec(line)?.[1] ?? "";
    expect(code).toHaveLength(6);
    return { line, code };
  };
  const guess = async (code: string) =>
    (await app.inject({ method: "POST", url: "/auth/phone/verify", headers, payload: { code } })).statusCode;
  const verified = async () =>
    (await t.ctx.db.selectFrom("users").select("phone_verified").where("id", "=", "ana").executeTakeFirstOrThrow())
      .phone_verified;
  const close = async () => {
    await app.close();
    await t.app.close();
  };
  return { ask, guess, verified, close, db: t.ctx.db };
}

const wrongCode = (code: string) => (code === "100000" ? "100001" : "100000");

describe("verifying a phone number", () => {
  it("verifies with the code from the log, which names only the number's last three digits", async () => {
    const p = await startPhoneApp();
    const { line, code } = await p.ask();
    expect(line).toContain("ending 987:");
    expect(line).not.toContain("0712345");
    expect(await p.guess(code)).toBe(200);
    expect(await p.verified()).toBe(1);
    await p.close();
  });

  it("still takes the right code after four wrong guesses", async () => {
    const p = await startPhoneApp();
    const { code } = await p.ask();
    for (let i = 0; i < 4; i++) expect(await p.guess(wrongCode(code))).toBe(404);
    expect(await p.guess(code)).toBe(200);
    await p.close();
  });

  it("refuses the right code after five wrong guesses, until a new one is asked for", async () => {
    const p = await startPhoneApp();
    const { code } = await p.ask();
    for (let i = 0; i < 5; i++) expect(await p.guess(wrongCode(code))).toBe(404);
    expect(await p.guess(code)).toBe(404);
    expect(await p.verified()).toBe(0);
    const next = await p.ask();
    expect(await p.guess(next.code)).toBe(200);
    await p.close();
  });

  // At the store, because injected requests run one after another and never meet between two queries.
  it("counts five wrong guesses that arrive at the same moment", async () => {
    const p = await startPhoneApp();
    const { code } = await p.ask();
    const store = new UsersAuthRepository(p.db);
    await Promise.all(Array.from({ length: 5 }, () => store.verifyPhoneCode("ana", wrongCode(code))));
    expect(await p.guess(code)).toBe(404);
    await p.close();
  });

  it("ends the older code when a new one is asked for", async () => {
    const p = await startPhoneApp();
    const first = await p.ask();
    let second = await p.ask();
    while (second.code === first.code) second = await p.ask();
    expect(await p.guess(first.code)).toBe(404);
    expect(await p.guess(second.code)).toBe(200);
    await p.close();
  });
});

describe("signing in", () => {
  it("takes the address in any capitals, and still asks for the right password", async () => {
    const t = await startTestApp();
    await t.ctx.db
      .insertInto("users")
      .values({
        id: "ana",
        email: "ana@example.com",
        password_hash: await hashPassword("parola-anei"),
        email_verified: 1,
      })
      .execute();
    const signIn = (password: string) =>
      t.app.inject({ method: "POST", url: "/auth/login", payload: { email: "Ana@Example.com", password } });

    const right = await signIn("parola-anei");
    expect([right.statusCode, right.json<{ user?: { id: string } }>().user?.id]).toEqual([200, "ana"]);
    expect((await signIn("alta-parola")).statusCode).toBe(401);
    await t.app.close();
  });

  it("signs in the account spelled as typed when two differ only in capitals", async () => {
    const t = await startTestApp();
    const password_hash = await hashPassword("parola-anei");
    await t.ctx.db
      .insertInto("users")
      .values([
        { id: "mic", email: "ana@example.com", password_hash, email_verified: 1 },
        { id: "mare", email: "Ana@example.com", password_hash, email_verified: 1 },
      ])
      .execute();
    const signedIn = async (email: string) => {
      const answer = await t.app.inject({
        method: "POST",
        url: "/auth/login",
        payload: { email, password: "parola-anei" },
      });
      return answer.json<{ user?: { id: string } }>().user?.id;
    };

    expect(await signedIn("Ana@example.com")).toBe("mare");
    expect(await signedIn("ana@example.com")).toBe("mic");
    // Neither is spelled so: the one with the first id, each time.
    expect([await signedIn("ANA@example.com"), await signedIn("aNa@example.com")]).toEqual(["mare", "mare"]);
    await t.app.close();
  });
});
