import { afterEach, describe, expect, it, vi } from "vitest";
import { storedDate } from "./stored-date.js";

afterEach(() => {
  vi.unstubAllEnvs();
});

describe.each(["UTC", "Europe/Bucharest", "America/New_York"])("a stored time, read on a server in %s", (zone) => {
  it.each([
    ["2026-12-22 12:18:33", "2026-12-22T12:18:33.000Z"],
    ["2026-12-22 12:18:33.250", "2026-12-22T12:18:33.250Z"],
    ["2026-12-22 12:18", "2026-12-22T12:18:00.000Z"],
    ["2026-12-22T12:18:33", "2026-12-22T12:18:33.000Z"],
  ])("takes %s, which names no zone, as UTC", (stored, utc) => {
    vi.stubEnv("TZ", zone);
    expect(storedDate(stored).toISOString()).toBe(utc);
  });

  it.each([
    ["2026-12-22T12:18:33.250Z", "2026-12-22T12:18:33.250Z"],
    ["2026-12-22T14:18:33+02:00", "2026-12-22T12:18:33.000Z"],
    ["2026-12-22 07:18:33-05:00", "2026-12-22T12:18:33.000Z"],
  ])("takes %s at its own zone", (stored, utc) => {
    vi.stubEnv("TZ", zone);
    expect(storedDate(stored).toISOString()).toBe(utc);
  });
});
