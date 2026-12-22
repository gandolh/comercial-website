import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { useAuth } from "./auth";
import { axiosInstance } from "./axios";

const USER = {
  id: "u1",
  email: "demo@example.com",
  display_name: "Demo",
  avatar_url: null,
  email_verified: true,
  phone: null,
  phone_verified: false,
  bio: "Fac fonturi.",
};

// The answers the server gives to the next requests, in order: a status, or a dropped connection.
let answers: (number | "drop")[] = [];
let arrivals: number[] = [];
let server: Server;
let storage: Map<string, string>;

beforeAll(async () => {
  server = createServer((req, res) => {
    arrivals.push(performance.now());
    const answer = answers.shift() ?? "drop";
    if (answer === "drop") {
      req.socket.destroy();
      return;
    }
    res.writeHead(answer, { "content-type": "application/json" });
    res.end(JSON.stringify(answer === 200 ? USER : { error: "no" }));
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  axiosInstance.defaults.baseURL = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});

afterAll(async () => {
  await new Promise((resolve) => server.close(resolve));
});

beforeEach(() => {
  arrivals = [];
  storage = new Map([["auth_token", "good"]]);
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, value: string) => storage.set(key, value),
    removeItem: (key: string) => storage.delete(key),
  });
});

afterEach(() => {
  useAuth.getState().logout();
  vi.unstubAllGlobals();
});

describe("loading the person at start", () => {
  it("deletes the token on a 401, without trying again", async () => {
    answers = [401];
    await useAuth.getState().hydrate();
    expect(arrivals).toHaveLength(1);
    expect(storage.get("auth_token")).toBeUndefined();
    expect(useAuth.getState()).toMatchObject({ user: null, isAuthenticated: false, startFailed: false });
  });

  it("tries again a second after a 503, and signs in on the 200", async () => {
    answers = [503, 200];
    await useAuth.getState().hydrate();
    expect(arrivals).toHaveLength(2);
    expect(arrivals[1] - arrivals[0]).toBeGreaterThan(900);
    expect(storage.get("auth_token")).toBe("good");
    expect(useAuth.getState()).toMatchObject({ user: USER, isAuthenticated: true, startFailed: false });
  });

  it(
    "keeps the token after three tries with no network, and signs in when asked again",
    { timeout: 20_000 },
    async () => {
      answers = ["drop", "drop", "drop"];
      await useAuth.getState().hydrate();
      expect(arrivals).toHaveLength(3);
      expect(arrivals[2] - arrivals[1]).toBeGreaterThan(2900);
      expect(storage.get("auth_token")).toBe("good");
      expect(useAuth.getState()).toMatchObject({ user: null, isHydrating: false, startFailed: true });

      answers = [200];
      await useAuth.getState().hydrate();
      expect(useAuth.getState()).toMatchObject({ user: USER, isAuthenticated: true, startFailed: false });
    },
  );

  it("puts no loader over someone already signed in while it reloads them", async () => {
    useAuth.setState({ user: USER, isAuthenticated: true });
    answers = [200];
    const reload = useAuth.getState().hydrate();
    expect(useAuth.getState().isHydrating).toBe(false);
    await reload;
  });
});
