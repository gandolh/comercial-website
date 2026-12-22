import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { useAuth } from "./auth";
import { axiosInstance } from "./axios";

const ORIGIN = "https://app.test";
const USER = {
  id: "u1",
  email: "demo@example.com",
  display_name: "Demo",
  avatar_url: null,
  email_verified: true,
  phone: null,
  phone_verified: false,
};

let server: Server;

beforeAll(async () => {
  server = createServer((req, res) => {
    const signedIn = req.headers.authorization === "Bearer good";
    res.writeHead(signedIn ? 200 : 401, { "content-type": "application/json" });
    res.end(JSON.stringify(signedIn ? USER : { error: "Unauthorized" }));
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  axiosInstance.defaults.baseURL = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});

afterAll(async () => {
  await new Promise((resolve) => server.close(resolve));
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  useAuth.setState({ user: null, isAuthenticated: false, isHydrating: false });
});

function openPage(pathname: string, search = "", token = "stale") {
  const storage = new Map([["auth_token", token]]);
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, value: string) => storage.set(key, value),
    removeItem: (key: string) => storage.delete(key),
  });
  const location = { pathname, search, href: `${ORIGIN}${pathname}${search}` };
  vi.stubGlobal("window", { location });
  return { location, token: () => storage.get("auth_token") ?? null };
}

describe("the token check on load", () => {
  it("clears a stale token and leaves a public page where it is", async () => {
    const page = openPage("/anunturi/10000000000000000000000000000002");
    await useAuth.getState().hydrate();
    expect(page.token()).toBeNull();
    expect(useAuth.getState()).toMatchObject({ user: null, isAuthenticated: false, isHydrating: false });
    expect(page.location.href).toBe(`${ORIGIN}/anunturi/10000000000000000000000000000002`);
  });

  it("signs in with a good token", async () => {
    const page = openPage("/cont", "", "good");
    await useAuth.getState().hydrate();
    expect(page.token()).toBe("good");
    expect(useAuth.getState()).toMatchObject({ user: USER, isAuthenticated: true, isHydrating: false });
    expect(page.location.href).toBe(`${ORIGIN}/cont`);
  });
});

describe("a 401 from any other call", () => {
  it("sends a signed-in page to sign in with the way back", async () => {
    const page = openPage("/cont/anunturi");
    await expect(axiosInstance.get("/listings/mine")).rejects.toMatchObject({ response: { status: 401 } });
    expect(page.token()).toBeNull();
    expect(page.location.href).toBe("/autentificare?next=%2Fcont%2Fanunturi");
  });

  it("keeps the way back inside the base path, query included", async () => {
    vi.stubEnv("BASE_URL", "/piataro/");
    const page = openPage("/piataro/comenzi/confirmare", "?order_id=30000000000000000000000000000002");
    await expect(axiosInstance.get("/orders/x")).rejects.toMatchObject({ response: { status: 401 } });
    expect(page.location.href).toBe(
      "/piataro/autentificare?next=%2Fcomenzi%2Fconfirmare%3Forder_id%3D30000000000000000000000000000002",
    );
  });

  it("leaves the sign-in pages where they are", async () => {
    for (const [base, pathname] of [
      ["/", "/autentificare"],
      ["/piataro/", "/piataro/autentificare"],
      ["/", "/autentificare/ward"],
    ] as const) {
      vi.stubEnv("BASE_URL", base);
      const page = openPage(pathname, "?next=%2Fcont");
      await expect(axiosInstance.get("/favorites")).rejects.toMatchObject({ response: { status: 401 } });
      expect(page.token(), pathname).toBeNull();
      expect(page.location.href, pathname).toBe(`${ORIGIN}${pathname}?next=%2Fcont`);
    }
  });
});

describe("a late 401 of an earlier sign-in", () => {
  it("leaves the token stored since, and the page where it is", async () => {
    const page = openPage("/cont/anunturi");
    let sent: () => void = () => {};
    const arrived = new Promise<void>((resolve) => (sent = resolve));
    server.once("request", sent);
    const old = axiosInstance.get("/listings/mine");
    await arrived;
    // Another person signed in while the refused request was on its way.
    localStorage.setItem("auth_token", "good");
    await expect(old).rejects.toMatchObject({ response: { status: 401 } });
    expect(page.token()).toBe("good");
    expect(page.location.href).toBe(`${ORIGIN}/cont/anunturi`);
  });
});
