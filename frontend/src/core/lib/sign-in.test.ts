import { describe, expect, it } from "vitest";
import { safeNextPath } from "./sign-in";

describe("the way back after sign in", () => {
  it("keeps a path inside the app, with its query", () => {
    expect(safeNextPath("/cont")).toBe("/cont");
    expect(safeNextPath("/comenzi/confirmare?order_id=30000000000000000000000000000002")).toBe(
      "/comenzi/confirmare?order_id=30000000000000000000000000000002",
    );
  });

  it("falls back to Home when there is none", () => {
    expect(safeNextPath(null)).toBe("/");
    expect(safeNextPath("")).toBe("/");
  });

  it("falls back to Home for anything that leaves the app", () => {
    for (const next of [
      "//evil.example/cont",
      "/\\evil.example/cont",
      "/\t/evil.example/cont",
      "/\n/evil.example/cont",
      "https://evil.example/cont",
      "javascript:alert(1)",
      "cont",
    ]) {
      expect(safeNextPath(next), next).toBe("/");
    }
  });

  it("never returns to the sign-in pages", () => {
    for (const next of [
      "/autentificare",
      "/autentificare?next=%2Fcont",
      "/autentificare/",
      "/autentificare/ward",
      "/cont/../autentificare",
      "/Autentificare",
      "/AUTENTIFICARE/ward",
    ]) {
      expect(safeNextPath(next), next).toBe("/");
    }
  });
});
