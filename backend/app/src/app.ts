import { auth } from "./plugins/auth.js";
import { createDb } from "./db/index.js";
import { AttemptLimiter } from "./lib/attempt-limiter.js";
import { createEmailService } from "./lib/email.js";
import { errors } from "./plugins/errors.js";
import { http } from "./plugins/http.js";
import { StorageService } from "./lib/storage.js";
import { serializerCompiler, validatorCompiler } from "@fastify/type-provider-zod";
import Fastify, { type FastifyInstance, type FastifyRequest, type FastifyServerOptions } from "fastify";
import type { Config } from "./config.js";
import { getCorsOrigins } from "./config.js";
import type { AppContext } from "./context.js";
import { startExpiryReminderJob } from "./features/reminders/index.js";
import { authRoutes } from "./features/auth/index.js";
import { healthRoutes } from "./features/health/index.js";
import { usersRoutes } from "./features/users/index.js";
import { favoritesRoutes } from "./features/favorites/index.js";
import { listingsRoutes } from "./features/listings/index.js";
import { imagesRoutes } from "./features/images/index.js";
import { assetsRoutes } from "./features/assets/index.js";
import { messagingRoutes } from "./features/messaging/index.js";
import { ordersRoutes } from "./features/orders/index.js";
import { reviewsRoutes } from "./features/reviews/index.js";
import { bundlesRoutes } from "./features/bundles/index.js";
import { wardRoutes } from "./features/ward/index.js";
import { payoutsRoutes } from "./features/payouts/index.js";
import { wardClientFrom } from "./features/ward/index.js";
import type { WardClient } from "../vendor/ward/ward-auth.js";

/** A silence on a connection longer than this ends it: a phone that stops reading a download, or a weak signal. */
export const SERVER_TIMEOUTS = { connectionTimeout: 120_000, keepAliveTimeout: 125_000 } as const;

type ServerOptions = Pick<FastifyServerOptions, "logger" | "trustProxy" | "connectionTimeout" | "keepAliveTimeout">;

export interface BuildAppOptions {
  server?: ServerOptions;
  ward?: WardClient | null;
  reminders?: boolean;
  maxUploadBytes?: number;
}

/** The fields Fastify logs of a request, with the path in place of the whole address. */
function loggedRequest(request: FastifyRequest) {
  return {
    method: request.method,
    url: request.url.split("?", 1)[0] ?? request.url,
    version: request.headers["accept-version"]?.toString(),
    host: request.host,
    remoteAddress: request.ip,
    remotePort: request.socket.remotePort,
  };
}

function loggerSettings(logger: ServerOptions["logger"]): ServerOptions["logger"] {
  if (logger === undefined || logger === false) return false;
  const given = logger === true ? {} : logger;
  return { ...given, serializers: { ...given.serializers, req: loggedRequest } };
}

export async function buildApp(
  config: Config,
  options: BuildAppOptions = {},
): Promise<{ app: FastifyInstance; ctx: AppContext }> {
  const app = Fastify({ ...options.server, logger: loggerSettings(options.server?.logger) });
  app.setValidatorCompiler(validatorCompiler);
  app.setSerializerCompiler(serializerCompiler);

  await app.register(errors);
  await app.register(http, {
    corsOrigins: getCorsOrigins(config.corsAllowedOrigins),
    uploadsDir: config.uploadsDir,
    maxUploadBytes: options.maxUploadBytes,
  });
  await app.register(auth, { secret: config.jwtSecret });

  const ctx: AppContext = {
    db: createDb(config.databasePath),
    config,
    storage: new StorageService({ uploadsDir: config.uploadsDir, publicBaseUrl: config.publicBaseUrl }),
    assetStorage: new StorageService({ uploadsDir: config.assetsDir, publicBaseUrl: config.publicBaseUrl }),
    email: createEmailService({}),
    passwordLimiter: new AttemptLimiter(),
    log: app.log,
  };

  let stopReminders: (() => void) | undefined;
  if (options.reminders === true) {
    app.addHook("onReady", async () => {
      stopReminders = startExpiryReminderJob(ctx);
    });
  }
  app.addHook("onClose", async () => {
    stopReminders?.();
    await ctx.db.destroy();
  });

  await app.register(healthRoutes);

  await app.register(authRoutes, ctx);
  await app.register(usersRoutes, ctx);
  await app.register(favoritesRoutes, ctx);
  await app.register(listingsRoutes, ctx);
  await app.register(imagesRoutes, ctx);
  await app.register(assetsRoutes, ctx);
  await app.register(messagingRoutes, ctx);
  await app.register(ordersRoutes, ctx);
  await app.register(reviewsRoutes, ctx);
  await app.register(bundlesRoutes, ctx);
  await app.register(payoutsRoutes, ctx);
  const ward = options.ward === undefined ? await wardClientFrom(config.ward) : (options.ward ?? undefined);
  await app.register(wardRoutes, { ...ctx, ward });

  return { app, ctx };
}
