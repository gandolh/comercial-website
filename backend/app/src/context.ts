import type { FastifyBaseLogger } from "fastify";
import type { Db } from "./db/index.js";
import type { EmailService } from "./lib/email.js";
import type { StorageService } from "./lib/storage.js";
import type { Config } from "./config.js";
import type { AttemptLimiter } from "./lib/attempt-limiter.js";

export interface AppContext {
  db: Db;
  config: Config;
  storage: StorageService;
  assetStorage: StorageService;
  email: EmailService;
  passwordLimiter: AttemptLimiter;
  log: FastifyBaseLogger;
}
