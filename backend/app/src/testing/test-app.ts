import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { signToken } from "../lib/tokens.js";
import { buildApp, type BuildAppOptions } from "../app.js";
import type { Config } from "../config.js";
import { prepareStorage } from "../startup/prepare-storage.js";
import type { WardClient } from "../../vendor/ward/ward-auth.js";

export const TEST_JWT_SECRET = "test-app-secret";

export async function startTestApp(
  overrides: Partial<Config> = {},
  ward: WardClient | null = null,
  options: Omit<BuildAppOptions, "ward"> = {},
) {
  const root = mkdtempSync(path.join(tmpdir(), "piataro-test-"));
  const config: Config = {
    databasePath: path.join(root, "test.db"),
    uploadsDir: path.join(root, "uploads"),
    assetsDir: path.join(root, "assets"),
    publicBaseUrl: "http://localhost:8080",
    jwtSecret: TEST_JWT_SECRET,
    jwtExpirySeconds: 3600,
    corsAllowedOrigins: "http://localhost:5173",
    host: "127.0.0.1",
    port: 0,
    frontendBaseUrl: "http://localhost:5173",
    logLevel: "silent",
    trustedProxies: ["loopback"],
    ward: undefined,
    ...overrides,
  };
  await prepareStorage(config);
  const { app, ctx } = await buildApp(config, { ...options, ward });
  await app.ready();
  const bearer = (userId: string) => ({ authorization: `Bearer ${signToken(userId, TEST_JWT_SECRET, 3600)}` });
  return { app, ctx, config, root, bearer };
}
