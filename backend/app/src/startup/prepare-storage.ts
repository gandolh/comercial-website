import Database from "better-sqlite3";
import { mkdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { runMigrations } from "../db/migrator.js";
import type { Config } from "../config.js";
import { moveAssetsOutOfUploads } from "./move-assets.js";

const MIGRATIONS_DIR = fileURLToPath(new URL("../../../migrations", import.meta.url));

export interface PreparedStorage {
  migrations: string[];
  movedAssets: number;
}

export async function prepareStorage(
  config: Pick<Config, "databasePath" | "uploadsDir" | "assetsDir">,
): Promise<PreparedStorage> {
  await mkdir(path.dirname(config.databasePath), { recursive: true });
  await mkdir(config.uploadsDir, { recursive: true });
  await mkdir(config.assetsDir, { recursive: true });

  const sqliteDb = new Database(config.databasePath);
  try {
    const migrations = runMigrations(sqliteDb, MIGRATIONS_DIR);
    const movedAssets = await moveAssetsOutOfUploads(sqliteDb, config.uploadsDir, config.assetsDir);
    return { migrations, movedAssets };
  } finally {
    sqliteDb.close();
  }
}
