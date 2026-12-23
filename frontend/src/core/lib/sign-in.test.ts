import { afterEach, describe, expect, it, vi } from "vitest";
import { safeNextPath, signInHref } from "./sign-in";

describe("the plain link to sign in", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("stays under the base path the app is served at", () => {
    for (const [base, href] of [
      ["/", "/autentificare?next=%2Fanunturi%3Fq%3Dpachet"],
      ["/piataro/", "/piataro/autentificare?next=%2Fanunturi%3Fq%3Dpachet"],
    ] as const) {
      vi.stubEnv("BASE_URL", base);
      expect(signInHref("/anunturi?q=pachet"), base).toBe(href);
    }
    expect(signInHref()).toBe("/piataro/autentificare");
  });
});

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
