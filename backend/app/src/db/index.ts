import Database from "better-sqlite3";
import { Kysely, SqliteDialect, sql } from "kysely";
import type { Database as DbSchema } from "./schema.js";

export * from "./schema.js";
export { runMigrations } from "./migrator.js";

export type Db = Kysely<DbSchema>;

export function createDb(databasePath: string): Db {
  return new Kysely<DbSchema>({
    dialect: new SqliteDialect({
      database: new Database(databasePath),
    }),
  });
}

/**
 * A transaction that takes SQLite's write lock before it reads, so no other process changes what it has read. Kysely's
 * own begins without the lock: two that read the same rows can't both write, and one fails.
 */
export async function writeTransaction<T>(db: Db, work: (trx: Db) => Promise<T>): Promise<T> {
  return await db.connection().execute(async (trx) => {
    await sql`begin immediate`.execute(trx);
    try {
      const result = await work(trx);
      await sql`commit`.execute(trx);
      return result;
    } catch (err) {
      await sql`rollback`.execute(trx);
      throw err;
    }
  });
}
