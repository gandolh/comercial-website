import { afterEach, describe, expect, it, vi } from "vitest";
import { startTestApp } from "../../testing/test-app.js";

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("the favourites", () => {
  it.each(["UTC", "Europe/Bucharest", "America/New_York"])(
    "answer dates in SQLite's form as UTC, on a server in %s",
    async (zone) => {
      vi.stubEnv("TZ", zone);
      const t = await startTestApp();
      await t.ctx.db
        .insertInto("users")
        .values([
          { id: "seller", email: "seller@test.ro", password_hash: "x" },
          { id: "buyer", email: "buyer@test.ro", password_hash: "x" },
        ])
        .execute();
      await t.ctx.db
        .insertInto("listings")
        .values({
          id: "l1",
          user_id: "seller",
          title: "Pensule acuarelă pentru Procreate",
          description: "Treizeci de pensule de acuarelă",
          category: "grafica",
          active: 1,
          expires_at: "2026-12-25 11:00:00",
          created_at: "2026-12-01 09:30:00",
        })
        .execute();
      await t.ctx.db.insertInto("favorites").values({ user_id: "buyer", listing_id: "l1" }).execute();

      const res = await t.app.inject({ method: "GET", url: "/me/favorites", headers: t.bearer("buyer") });

      expect(res.json()).toMatchObject([
        { id: "l1", posted_at: "2026-12-01T09:30:00.000Z", expires_at: "2026-12-25T11:00:00.000Z" },
      ]);
      await t.app.close();
    },
  );
});
