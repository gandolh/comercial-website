import { existsSync } from "node:fs";
import { mkdir, rename } from "node:fs/promises";
import path from "node:path";
import type Database from "better-sqlite3";

export async function moveAssetsOutOfUploads(
  db: Database.Database,
  uploadsDir: string,
  assetsDir: string,
): Promise<number> {
  const rows = db.prepare("SELECT s3_key FROM listing_assets").all() as { s3_key: string }[];
  let moved = 0;
  for (const { s3_key } of rows) {
    const from = path.join(uploadsDir, s3_key);
    const to = path.join(assetsDir, s3_key);
    if (!existsSync(from) || existsSync(to)) continue;
    await mkdir(path.dirname(to), { recursive: true });
    await rename(from, to);
    moved += 1;
  }
  return moved;
}
