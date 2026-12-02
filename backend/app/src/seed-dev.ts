import Database from "better-sqlite3";
import { readdirSync, readFileSync } from "node:fs";
import { mkdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { runMigrations } from "./db/migrator.js";
import { ConfigError, loadDevMockConfig, loadDevSeedConfig, loadEnvFile } from "./config.js";
import { seedDevMock } from "./seed-dev-mock.js";

const here = path.dirname(fileURLToPath(import.meta.url));
loadEnvFile();

let databasePath: string;
try {
  ({ databasePath } = loadDevSeedConfig());
} catch (err) {
  if (!(err instanceof ConfigError)) throw err;
  console.error(err.message);
  process.exit(1);
}
await mkdir(path.dirname(databasePath), { recursive: true });
const db = new Database(databasePath);
runMigrations(db, path.resolve(here, "../../migrations"));
const seedDir = path.resolve(here, "../../seed/dev");
for (const file of readdirSync(seedDir)
  .filter((f) => f.endsWith(".sql"))
  .sort()) {
  db.exec(readFileSync(path.join(seedDir, file), "utf8"));
  console.log(`seed:dev applied ${file}`);
}
const mock = loadDevMockConfig();
await seedDevMock(db, mock);
console.log("seed:dev added the mock sellers, listings, orders, messages and pictures");
if (!mock.password) console.log("seed:dev left the accounts' passwords alone (set PIATARO_E2E_PASSWORD to choose one)");
db.close();
