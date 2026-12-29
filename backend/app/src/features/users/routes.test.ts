import { describe, it, expect, afterEach, beforeEach, vi } from "vitest";
import { hashPassword } from "../../lib/tokens.js";
import { startTestApp } from "../../testing/test-app.js";

function multipart(filename: string, mime: string, content: string) {
  const boundary = "----piataro-test";
  const payload = `--${boundary}\r\nContent-Disposition: form-data; name="file"; filename="${filename}"\r\nContent-Type: ${mime}\r\n\r\n${content}\r\n--${boundary}--\r\n`;
  return { payload, contentType: `multipart/form-data; boundary=${boundary}` };
}

describe("the password change's schema", () => {
  it("answers a malformed body 422 with the first issue's message, before it asks for a session", async () => {
    const t = await startTestApp();
    for (const headers of [{}, t.bearer("someone")]) {
      const res = await t.app.inject({
        method: "PATCH",
        url: "/users/me/password",
        headers,
        payload: { current_password: "anything", new_password: "short-pass" },
      });
      expect([res.statusCode, res.json()]).toEqual([
        422,
        { error: "Too small: expected string to have >=12 characters" },
      ]);
    }
    const signedOut = await t.app.inject({
      method: "PATCH",
      url: "/users/me/password",
      payload: { current_password: "long-enough", new_password: "long-enough-new" },
    });
    expect(signedOut.statusCode).toBe(401);
    await t.app.close();
  });
});

describe("the password change", () => {
  const oldPassword = "the-old-password";
  const newPassword = "the-new-password-1";

  async function withUser() {
    const t = await startTestApp();
    await t.ctx.db
      .insertInto("users")
      .values({ id: "u1", email: "u1@test.ro", password_hash: await hashPassword(oldPassword) })
      .execute();
    const change = (current_password: string, new_password: string) =>
      t.app.inject({
        method: "PATCH",
        url: "/users/me/password",
        headers: t.bearer("u1"),
        payload: { current_password, new_password },
      });
    const login = (password: string) =>
      t.app.inject({ method: "POST", url: "/auth/login", payload: { email: "u1@test.ro", password } });
    return { t, change, login };
  }

  it("answers 403 for a wrong current password and keeps the old one", async () => {
    const { t, change, login } = await withUser();
    const res = await change("not-the-password", newPassword);
    expect([res.statusCode, res.json()]).toEqual([403, { error: "current password is incorrect" }]);
    expect((await login(oldPassword)).statusCode).toBe(200);
    expect((await login(newPassword)).statusCode).toBe(401);
    await t.app.close();
  });

  it("answers 422 for a new password under 12 characters and changes nothing", async () => {
    const { t, change, login } = await withUser();
    const res = await change(oldPassword, "eleven-char");
    expect(res.statusCode).toBe(422);
    expect((await login(oldPassword)).statusCode).toBe(200);
    await t.app.close();
  });

  it("changes the password: the old one stops signing in and the new one signs in", async () => {
    const { t, change, login } = await withUser();
    const res = await change(oldPassword, newPassword);
    expect([res.statusCode, res.json()]).toEqual([200, {}]);
    expect((await login(oldPassword)).statusCode).toBe(401);
    expect((await login(newPassword)).statusCode).toBe(200);
    await t.app.close();
  });
});

describe("the avatar upload", () => {
  it("answers a public URL under /uploads/ that the app serves", async () => {
    const t = await startTestApp();
    await t.ctx.db.insertInto("users").values({ id: "u1", email: "u1@test.ro", password_hash: "x" }).execute();
    const { payload, contentType } = multipart("me.png", "image/png", "png-bytes");
    const res = await t.app.inject({
      method: "POST",
      url: "/users/me/avatar",
      headers: { ...t.bearer("u1"), "content-type": contentType },
      payload,
    });
    expect(res.statusCode).toBe(200);
    const { public_url, s3_key } = res.json();
    expect(public_url).toBe(`http://localhost:8080/uploads/${s3_key}`);
    expect(s3_key).toMatch(/^avatars\/u1\//);
    const file = await t.app.inject({ method: "GET", url: new URL(public_url).pathname });
    expect(file.statusCode).toBe(200);
    expect(file.body).toBe("png-bytes");
    await t.app.close();
  });
});

describe("a person's picture in the replies", () => {
  const password = "a-long-password";

  async function withPicture(avatar_url: string | null) {
    const t = await startTestApp();
    await t.ctx.db
      .insertInto("users")
      .values({ id: "u1", email: "u1@test.ro", password_hash: await hashPassword(password), avatar_url })
      .execute();
    const stored = async () =>
      (await t.ctx.db.selectFrom("users").select("avatar_url").where("id", "=", "u1").executeTakeFirstOrThrow())
        .avatar_url;
    const replies = async () => {
      const headers = t.bearer("u1");
      const me = await t.app.inject({ method: "GET", url: "/users/me", headers });
      const saved = await t.app.inject({ method: "PATCH", url: "/users/me", headers, payload: { bio: "Desenez" } });
      const profile = await t.app.inject({ method: "GET", url: "/users/u1" });
      const signIn = await t.app.inject({
        method: "POST",
        url: "/auth/login",
        payload: { email: "u1@test.ro", password },
      });
      return {
        me: me.json().avatar_url,
        saved: saved.json().avatar_url,
        profile: profile.json().avatar_url,
        signIn: signIn.json().user.avatar_url,
      };
    };
    return { t, stored, replies };
  }

  it("is the address of the uploaded file everywhere, and the row keeps the bare key", async () => {
    const { t, stored, replies } = await withPicture(null);
    const { payload, contentType } = multipart("me.png", "image/png", "png-bytes");
    const upload = await t.app.inject({
      method: "POST",
      url: "/users/me/avatar",
      headers: { ...t.bearer("u1"), "content-type": contentType },
      payload,
    });
    const { public_url, s3_key } = upload.json();
    expect(await stored()).toBe(s3_key);

    const answered = await replies();
    expect(answered).toEqual({ me: public_url, saved: public_url, profile: public_url, signIn: public_url });
    const file = await t.app.inject({ method: "GET", url: new URL(answered.profile).pathname });
    expect([file.statusCode, file.body]).toEqual([200, "png-bytes"]);
    expect(await stored()).toBe(s3_key);
    await t.app.close();
  });

  it.each([
    ["a full address", "https://pictures.example.test/me.png"],
    ["no picture", null],
  ])("is as stored for %s", async (_name, value) => {
    const { t, stored, replies } = await withPicture(value);
    expect(await replies()).toEqual({ me: value, saved: value, profile: value, signIn: value });
    expect(await stored()).toBe(value);
    await t.app.close();
  });
});

describe("the public profile", () => {
  it("does not hold the person's phone number, signed out or signed in", async () => {
    const t = await startTestApp();
    await t.ctx.db
      .insertInto("users")
      .values([
        {
          id: "seller",
          email: "seller@test.ro",
          password_hash: "x",
          email_verified: 1,
          phone: "+40712345678",
          phone_verified: 1,
          display_name: "Vânzător",
        },
        { id: "buyer", email: "buyer@test.ro", password_hash: "x", email_verified: 1, phone_verified: 0 },
      ])
      .execute();

    for (const headers of [{}, t.bearer("buyer")]) {
      const res = await t.app.inject({ method: "GET", url: "/users/seller", headers });
      expect([res.statusCode, res.json().display_name]).toEqual([200, "Vânzător"]);
      expect(res.body).not.toContain("712345678");
    }
    await t.app.close();
  });
});

describe.each(["UTC", "Europe/Bucharest", "America/New_York"])("times in SQLite's form, on a server in %s", (zone) => {
  let t: Awaited<ReturnType<typeof startTestApp>>;

  beforeEach(async () => {
    vi.stubEnv("TZ", zone);
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime("2026-12-22T12:00:00Z");
    t = await startTestApp();
    await t.ctx.db
      .insertInto("users")
      .values({ id: "seller", email: "seller@test.ro", password_hash: "x", created_at: "2026-11-01 08:15:00" })
      .execute();
  });
  afterEach(async () => {
    vi.useRealTimers();
    vi.unstubAllEnvs();
    await t.app.close();
  });

  const listing = (id: string, expires_at: string, published_at: string | null = null) => ({
    id,
    user_id: "seller",
    title: `Anunț ${id}`,
    description: "O descriere destul de lungă",
    category: "grafica",
    active: 1,
    expires_at,
    created_at: "2026-12-01 09:30:00",
    published_at,
  });
  const get = async (url: string) =>
    (await t.app.inject({ method: "GET", url, headers: t.bearer("seller") })).json<unknown>();

  it("counts a listing as active to its last hour, and as expiring in the last three days", async () => {
    await t.ctx.db
      .insertInto("listings")
      .values([
        listing("ended an hour ago", "2026-12-22 11:00:00"),
        listing("ends in an hour", "2026-12-22 13:00:00"),
        listing("ends in 71 hours", "2026-12-25 11:00:00"),
        listing("ends in 73 hours", "2026-12-25 13:00:00"),
      ])
      .execute();
    expect(await get("/users/me/stats")).toMatchObject({ listings: { active: 3, expired: 1, expiring_soon: 2 } });
  });

  it("frees the week's first place seven days after the oldest publication", async () => {
    // The window is counted by SQLite's own clock, so the publication is one that no real clock has passed.
    await t.ctx.db
      .insertInto("listings")
      .values(listing("l1", "2026-12-25 11:00:00", "2099-01-01 06:00:00"))
      .execute();
    expect(await get("/users/me/stats")).toMatchObject({ listings: { week_resets_at: "2099-01-08T06:00:00.000Z" } });
  });

  it("answers the account's and the listings' dates in UTC", async () => {
    await t.ctx.db.insertInto("listings").values(listing("l1", "2026-12-25 11:00:00")).execute();
    const account = { created_at: "2026-11-01T08:15:00.000Z" };
    expect(await get("/users/me")).toMatchObject(account);
    const saved = await t.app.inject({
      method: "PATCH",
      url: "/users/me",
      headers: t.bearer("seller"),
      payload: { bio: "Desenez pensule" },
    });
    expect(saved.json()).toMatchObject(account);
    expect(await get("/users/seller")).toMatchObject({ member_since: "2026-11-01T08:15:00.000Z" });
    expect(await get("/users/seller/listings")).toMatchObject([
      { posted_at: "2026-12-01T09:30:00.000Z", expires_at: "2026-12-25T11:00:00.000Z" },
    ]);
  });
});
