import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { isFree, expiryLabel, serverDate } from "./formatters";

const before = process.env.TZ;
afterEach(() => {
  process.env.TZ = before;
});

describe.each(["Europe/Bucharest", "UTC"])("a time from the server, read in %s", (zone) => {
  beforeEach(() => {
    process.env.TZ = zone;
  });

  it.each([
    ["SQLite's text in winter", "2026-12-22 12:18:33", Date.UTC(2026, 11, 22, 12, 18, 33)],
    ["SQLite's text in summer", "2026-07-01 12:18:33", Date.UTC(2026, 6, 1, 12, 18, 33)],
    ["ISO with Z", "2026-12-22T12:18:33.000Z", Date.UTC(2026, 11, 22, 12, 18, 33)],
    ["ISO with an offset", "2026-07-01T15:18:33+03:00", Date.UTC(2026, 6, 1, 12, 18, 33)],
  ])("reads %s", (_name, value, expected) => {
    expect(serverDate(value).getTime()).toBe(expected);
  });
});

describe("the days left on a listing", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-01T12:00:00Z"));
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it.each([
    ["2026-12-01 23:00:00", "Expiră astăzi"],
    ["2026-12-02 11:59:00", "Expiră astăzi"],
    ["2026-12-02 12:00:00", "Expiră în 1 zi"],
    ["2026-12-08 11:00:00", "Expiră în 6 zile"],
    ["2026-12-31 12:00:00", "Expiră în 30 de zile"],
  ])("counts whole days to %s", (expiresAt, label) => {
    expect(expiryLabel(expiresAt)).toBe(label);
  });
});

describe("isFree", () => {
  it("takes no price and 0 for free, as the server does, and any other price for one to show", () => {
    expect([null, undefined, 0, 1, 49].map((price) => isFree(price))).toEqual([true, true, true, false, false]);
  });
});
