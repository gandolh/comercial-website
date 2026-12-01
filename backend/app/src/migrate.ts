import path from "node:path";
import { fileURLToPath } from "node:url";
import Database from "better-sqlite3";
import { runMigrations } from "./db/migrator.js";
import { loadEnvFile, resolveDataPaths } from "./config.js";

const here = path.dirname(fileURLToPath(import.meta.url));
const migrationsDir = path.resolve(here, "../../migrations");

async function main(): Promise<void> {
  loadEnvFile();
  const { databasePath } = resolveDataPaths();
  const db = new Database(databasePath);
  try {
    const ran = runMigrations(db, migrationsDir);
    if (ran.length === 0) {
      console.log("No pending migrations.");
    } else {
      console.log(`Applied ${ran.length} migration(s):`);
      for (const name of ran) console.log(`  - ${name}`);
    }
  } finally {
    db.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
