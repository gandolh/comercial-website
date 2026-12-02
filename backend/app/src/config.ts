import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { z } from "zod";
import { wardClientOptionsFromEnv } from "../vendor/ward/ward-auth.js";
import type { WardClientOptions } from "../vendor/ward/ward-auth.js";

const ENV_FILE = fileURLToPath(new URL("../../.env", import.meta.url));

const LOG_LEVELS = ["fatal", "error", "warn", "info", "debug", "trace", "silent"] as const;
type LogLevel = (typeof LOG_LEVELS)[number];

export interface Config {
  databasePath: string;
  uploadsDir: string;
  assetsDir: string;
  publicBaseUrl: string;
  jwtSecret: string;
  jwtExpirySeconds: number;
  corsAllowedOrigins: string;
  host: string;
  port: number;
  frontendBaseUrl: string;
  logLevel: LogLevel;
  trustedProxies: string[];
  ward: WardClientOptions | undefined;
}

export class ConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ConfigError";
  }
}

function unset(value: unknown): unknown {
  return value === "" ? undefined : value;
}

function lenientInt(value: unknown): unknown {
  if (typeof value !== "string" || value === "") return undefined;
  const parsed = parseInt(value, 10);
  return isNaN(parsed) ? undefined : parsed;
}

const dataPathsSchema = z.object({
  DATABASE_PATH: z.preprocess(unset, z.string().optional()),
  UPLOADS_DIR: z.preprocess(unset, z.string().optional()),
  ASSETS_DIR: z.preprocess(unset, z.string().optional()),
});

const envSchema = z.object({
  JWT_SECRET: z.preprocess(unset, z.string({ error: "JWT_SECRET environment variable is required" })),
  PORT: z.preprocess(lenientInt, z.number().int().default(8080)),
  PUBLIC_BASE_URL: z.preprocess(unset, z.string().optional()),
  JWT_EXPIRY_SECONDS: z.preprocess(lenientInt, z.number().int().default(86400)),
  CORS_ALLOWED_ORIGINS: z.preprocess(unset, z.string().default("http://localhost:5173")),
  HOST: z.preprocess(unset, z.string().default("0.0.0.0")),
  FRONTEND_BASE_URL: z.preprocess(unset, z.string().default("http://localhost:5173")),
  LOG_LEVEL: z.preprocess(unset, z.enum(LOG_LEVELS).default("info")),
  TRUSTED_PROXIES: z.preprocess(unset, z.string().default("loopback")),
});

function describe(error: z.ZodError): string {
  return error.issues.map((issue) => issue.message).join("\n");
}

export function resolveDataPaths(env: NodeJS.ProcessEnv = process.env): {
  databasePath: string;
  uploadsDir: string;
  assetsDir: string;
} {
  const parsed = dataPathsSchema.parse(env);
  return {
    databasePath: parsed.DATABASE_PATH ?? path.resolve("data/mercatus.db"),
    uploadsDir: parsed.UPLOADS_DIR ?? path.resolve("data/uploads"),
    assetsDir: parsed.ASSETS_DIR ?? path.resolve("data/assets"),
  };
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): Config {
  const parsed = envSchema.safeParse(env);
  if (!parsed.success) throw new ConfigError(describe(parsed.error));
  const e = parsed.data;
  return {
    ...resolveDataPaths(env),
    publicBaseUrl: e.PUBLIC_BASE_URL ?? `http://localhost:${e.PORT}`,
    jwtSecret: e.JWT_SECRET,
    jwtExpirySeconds: e.JWT_EXPIRY_SECONDS,
    corsAllowedOrigins: e.CORS_ALLOWED_ORIGINS,
    host: e.HOST,
    port: e.PORT,
    frontendBaseUrl: e.FRONTEND_BASE_URL,
    logLevel: e.LOG_LEVEL,
    trustedProxies: e.TRUSTED_PROXIES.split(",")
      .map((item) => item.trim())
      .filter((item) => item !== ""),
    ward: wardClientOptionsFromEnv(env),
  };
}

export function loadOwnerConfig(env: NodeJS.ProcessEnv = process.env): {
  email: string;
  password: string;
  name: string;
  databasePath: string;
} {
  const { OWNER_EMAIL: email, OWNER_PASSWORD: password, OWNER_NAME: name } = env;
  if (!email || !password || !name)
    throw new ConfigError("create-owner needs OWNER_EMAIL, OWNER_PASSWORD and OWNER_NAME.");
  if (password.length < 12) throw new ConfigError("OWNER_PASSWORD must be at least 12 characters.");
  return { email, password, name, databasePath: resolveDataPaths(env).databasePath };
}

export function loadDevSeedConfig(env: NodeJS.ProcessEnv = process.env): { databasePath: string } {
  if (env.NODE_ENV !== "development")
    throw new ConfigError("seed:dev creates accounts with a known password; it runs only with NODE_ENV=development.");
  return { databasePath: resolveDataPaths(env).databasePath };
}

export function loadDevMockConfig(env: NodeJS.ProcessEnv = process.env): {
  uploadsDir: string;
  assetsDir: string;
  password: string | undefined;
} {
  loadDevSeedConfig(env);
  const { uploadsDir, assetsDir } = resolveDataPaths(env);
  return { uploadsDir, assetsDir, password: env.PIATARO_E2E_PASSWORD || undefined };
}

export function loadEnvFile(file: string = ENV_FILE): string | undefined {
  if (!existsSync(file)) return undefined;
  process.loadEnvFile(file);
  return file;
}

export function getCorsOrigins(corsAllowedOrigins: string): string[] {
  return corsAllowedOrigins.split(",").map((origin) => origin.trim());
}
