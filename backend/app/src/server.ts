import closeWithGrace from "close-with-grace";
import { buildApp } from "./app.js";
import { loadConfig, loadEnvFile } from "./config.js";
import { prepareStorage } from "./startup/prepare-storage.js";

const envFile = loadEnvFile();
const config = loadConfig();
const prepared = await prepareStorage(config);

const { app } = await buildApp(config, {
  reminders: true,
  server: {
    logger: { level: config.logLevel },
    trustProxy: config.trustedProxies,
    connectionTimeout: 10_000,
    keepAliveTimeout: 125_000,
  },
});
app.log.info(envFile === undefined ? "no .env: settings from the environment" : `settings from ${envFile}`);
if (prepared.migrations.length > 0) app.log.info({ migrations: prepared.migrations }, "applied migrations");
if (prepared.movedAssets > 0)
  app.log.info(`moved ${prepared.movedAssets} asset file(s) out of the public uploads folder into ${config.assetsDir}`);

closeWithGrace({ delay: 10_000, logger: app.log }, async ({ signal, err }) => {
  if (err) app.log.error({ err }, "closing after an uncaught error");
  else app.log.info(`closing on ${signal ?? "request"}`);
  await app.close();
});

await app.listen({ host: config.host, port: config.port });
