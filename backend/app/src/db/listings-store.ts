import { expressionBuilder, sql, type SelectQueryBuilder, type SqlBool, type Updateable } from "kysely";
import { CompiledQuery } from "kysely";
import type { Database, ListingsTable } from "./schema.js";
import type { Db } from "./index.js";

export interface ListingRow {
  id: string;
  user_id: string;
  title: string;
  description: string;
  price_ron: number | null;
  category: string;
  active: number | boolean;
  view_count: number;
  expires_at: string;
  created_at: string;
  updated_at: string;
  asset_type: string;
  file_format: string | null;
  file_size_bytes: number | null;
  license_type: string;
  download_count: number;
  reminder_3day_sent_at: string | null;
  reminder_expiry_sent_at: string | null;
  is_bundle: number | boolean;
  published_at: string | null;
  deleted_at: string | null;
  files_updated_at: string | null;
}

export interface ExpiryReminderRow {
  listing_id: string;
  user_id: string;
  title: string;
  expires_at: string;
  owner_email: string;
  owner_display_name: string | null;
  reminder_type: "3zile" | "azi";
}

export interface ListingImageRow {
  id: string;
  listing_id: string;
  s3_key: string;
  position: number;
  width: number | null;
  height: number | null;
  bytes: number | null;
  created_at: string;
}

export interface SellerRow {
  id: string;
  display_name: string | null;
  avatar_url: string | null;
  phone_verified: number | boolean;
  created_at: string;
}

/**
 * The one comparison of a listing's expiry with the clock. Both sides go through datetime(): the column holds ISO text
 * ("…T…Z") or SQLite's own ("… …"), and compared as plain text a "T" sorts after a space until midnight UTC.
 */
export function expiryIs(operator: ">" | "<=", offset?: string, column = "expires_at"): string {
  return `datetime(${column}) ${operator} datetime('now'${offset ? `, '${offset}'` : ""})`;
}

/** Whether anyone ordered the listing, by itself or inside a bundle, whatever the order's status. */
export function wasOrdered(listingId: string) {
  const eb = expressionBuilder<Database, never>();
  return eb.or([
    eb.exists(eb.selectFrom("orders").select("orders.id").where("orders.listing_id", "=", listingId)),
    eb.exists(
      eb
        .selectFrom("bundle_items")
        .innerJoin("orders", "orders.listing_id", "bundle_items.bundle_listing_id")
        .select("orders.id")
        .where("bundle_items.child_listing_id", "=", listingId),
    ),
  ]);
}

export interface FileFilters {
  fileFormat?: string;
  licenseType?: string;
}

export class ListingsRepository {
  private db: Db;

  constructor(db: Db) {
    this.db = db;
  }

  async create(
    userId: string,
    title: string,
    description: string,
    priceRon: number | null,
    category: string,
    active: boolean,
  ): Promise<ListingRow> {
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 30);

    const result = await this.db
      .insertInto("listings")
      .values({
        user_id: userId,
        title,
        description,
        price_ron: priceRon,
        category,
        active: active ? 1 : 0,
        expires_at: expiresAt.toISOString(),
        published_at: active ? sql<string>`datetime('now')` : null,
      })
      .returningAll()
      .executeTakeFirstOrThrow();

    return result;
  }

  async getById(id: string): Promise<ListingRow | undefined> {
    return await this.db
      .selectFrom("listings")
      .selectAll()
      .where("id", "=", id)
      .where("deleted_at", "is", null)
      .executeTakeFirst();
  }

  async getByIdIncludingHidden(id: string): Promise<ListingRow | undefined> {
    return await this.db.selectFrom("listings").selectAll().where("id", "=", id).executeTakeFirst();
  }

  async update(
    id: string,
    title?: string,
    description?: string,
    priceRon?: number | null,
    category?: string,
    fileFormat?: string,
    fileSizeBytes?: number,
  ): Promise<ListingRow> {
    const updates: Updateable<ListingsTable> = {};
    if (title !== undefined) updates.title = title;
    if (description !== undefined) updates.description = description;
    if (priceRon !== undefined) updates.price_ron = priceRon;
    if (category !== undefined) updates.category = category;
    if (fileFormat !== undefined) updates.file_format = fileFormat;
    if (fileSizeBytes !== undefined) updates.file_size_bytes = fileSizeBytes;

    return await this.db
      .updateTable("listings")
      .set(updates)
      .where("id", "=", id)
      .returningAll()
      .executeTakeFirstOrThrow();
  }

  async deleteOrHide(id: string): Promise<void> {
    await this.db.transaction().execute(async (trx) => {
      const found = await trx.selectNoFrom(() => wasOrdered(id).as("ordered")).executeTakeFirstOrThrow();
      if (found.ordered) {
        await trx
          .updateTable("listings")
          .set({ active: 0, deleted_at: sql<string>`datetime('now')` })
          .where("id", "=", id)
          .execute();
      } else {
        await trx.deleteFrom("listings").where("id", "=", id).execute();
      }
    });
  }

  async setActive(id: string, active: boolean): Promise<ListingRow> {
    return await this.db
      .updateTable("listings")
      .set(active ? { active: 1, published_at: sql<string>`COALESCE(published_at, datetime('now'))` } : { active: 0 })
      .where("id", "=", id)
      .returningAll()
      .executeTakeFirstOrThrow();
  }

  async setExpiry(id: string, expiresAt: Date): Promise<ListingRow> {
    return await this.db
      .updateTable("listings")
      .set({ expires_at: expiresAt.toISOString() })
      .where("id", "=", id)
      .returningAll()
      .executeTakeFirstOrThrow();
  }

  async incrementViewCount(id: string): Promise<void> {
    await this.db
      .updateTable("listings")
      .set({ view_count: sql`view_count + 1` })
      .where("id", "=", id)
      .execute();
  }

  private buildFtsQuery(rawQ: string): string {
    const sanitized = rawQ.replace(/["'()*^:]/g, " ").trim();
    const tokens = sanitized.split(/\s+/).filter(Boolean);
    if (tokens.length === 0) return '""';
    return tokens.map((t, i) => (i === tokens.length - 1 ? `"${t}"*` : `"${t}"`)).join(" ");
  }

  async listByOwner(
    userId: string,
    filter: { active?: boolean; expired?: boolean; expiringDays?: number },
    page: number = 1,
    perPage: number = 12,
  ): Promise<{ listings: ListingRow[]; total: number }> {
    const perPageClamped = Math.min(Math.max(perPage, 1), 50);
    const pageNumber = Math.max(page, 1);
    let query = this.db.selectFrom("listings").where("user_id", "=", userId).where("deleted_at", "is", null);
    if (filter.expiringDays !== undefined) {
      query = query
        .where(sql<SqlBool>`active = 1`)
        .where(sql.raw<SqlBool>(expiryIs(">")))
        .where(sql.raw<SqlBool>(expiryIs("<=", `+${filter.expiringDays} days`)));
    } else if (filter.expired === true) {
      query = query.where(sql.raw<SqlBool>(expiryIs("<=")));
    } else if (filter.active === true) {
      query = query.where(sql<SqlBool>`active = 1`).where(sql.raw<SqlBool>(expiryIs(">")));
    } else if (filter.active === false) {
      query = query.where(sql<SqlBool>`active = 0`);
    }
    const countRow = await query.select(sql<number>`count(*)`.as("count")).executeTakeFirst();
    const listings = await query
      .selectAll()
      // Through datetime() for the same reason as in expiryIs.
      .orderBy(
        filter.expiringDays !== undefined ? sql`datetime(expires_at)` : sql`created_at`,
        filter.expiringDays !== undefined ? "asc" : "desc",
      )
      .limit(perPageClamped)
      .offset((pageNumber - 1) * perPageClamped)
      .execute();
    return { listings, total: Number(countRow?.count ?? 0) };
  }

  async search(
    q?: string,
    category?: string,
    priceMin?: number,
    priceMax?: number,
    dateFilter?: "24h" | "saptamana" | "oricand",
    verified?: boolean,
    sort?: "noi" | "pret_asc" | "pret_desc" | "relevanta",
    page: number = 1,
    perPage: number = 12,
    userId?: string,
    ownerView: boolean = false,
    { fileFormat, licenseType }: FileFilters = {},
  ): Promise<{ listings: ListingRow[]; total: number }> {
    const perPageClamped = Math.min(Math.max(perPage, 1), 50);
    const pageNumber = Math.max(page, 1);
    const offset = (pageNumber - 1) * perPageClamped;

    if (q && q.trim()) {
      return this._searchWithFts(
        q.trim(),
        category,
        priceMin,
        priceMax,
        dateFilter,
        verified,
        sort,
        pageNumber,
        perPageClamped,
        offset,
        userId,
        ownerView,
        { fileFormat, licenseType },
      );
    }

    let query = this.db.selectFrom("listings").selectAll().where("listings.deleted_at", "is", null);

    if (userId) query = query.where("user_id", "=", userId);
    if (!(userId && ownerView)) {
      query = query.where(sql<SqlBool>`active = 1`).where(sql.raw<SqlBool>(expiryIs(">")));
    }

    if (category) {
      query = query.where("category", "=", category);
    }

    if (fileFormat) query = query.where(sql<SqlBool>`lower(file_format) = ${fileFormat.toLowerCase()}`);
    if (licenseType) query = query.where("license_type", "=", licenseType);
    // A listing with no price is free, so it counts as 0.
    if (priceMin !== undefined) {
      query = query.where(sql<SqlBool>`coalesce(price_ron, 0) >= ${priceMin}`);
    }
    if (priceMax !== undefined) {
      query = query.where(sql<SqlBool>`coalesce(price_ron, 0) <= ${priceMax}`);
    }

    if (dateFilter && dateFilter !== "oricand") {
      if (dateFilter === "24h") {
        query = query.where(sql<SqlBool>`created_at >= datetime('now', '-1 day')`);
      } else if (dateFilter === "saptamana") {
        query = query.where(sql<SqlBool>`created_at >= datetime('now', '-7 days')`);
      }
    }

    // A subquery, not a join: the columns of `users` would overwrite the listing's `id` and `created_at`.
    const verifiedSeller = sql<SqlBool>`user_id in (select id from users where phone_verified = 1)`;
    if (verified) query = query.where(verifiedSeller);

    const sortedQuery =
      sort === "pret_asc"
        ? query.orderBy(sql`coalesce(price_ron, 0)`, "asc")
        : sort === "pret_desc"
          ? query.orderBy(sql`coalesce(price_ron, 0)`, "desc")
          : query.orderBy("created_at", "desc");

    let countQuery: SelectQueryBuilder<Database, "listings", { count: number | string }> = this.db
      .selectFrom("listings")
      .select(sql<number | string>`count(*)`.as("count"))
      .where("listings.deleted_at", "is", null);

    if (userId) countQuery = countQuery.where("user_id", "=", userId);
    if (!(userId && ownerView)) {
      countQuery = countQuery.where(sql<SqlBool>`active = 1`).where(sql.raw<SqlBool>(expiryIs(">")));
    }
    if (category) countQuery = countQuery.where("category", "=", category);
    if (fileFormat) countQuery = countQuery.where(sql<SqlBool>`lower(file_format) = ${fileFormat.toLowerCase()}`);
    if (licenseType) countQuery = countQuery.where("license_type", "=", licenseType);
    if (priceMin !== undefined) {
      countQuery = countQuery.where(sql<SqlBool>`coalesce(price_ron, 0) >= ${priceMin}`);
    }
    if (priceMax !== undefined) {
      countQuery = countQuery.where(sql<SqlBool>`coalesce(price_ron, 0) <= ${priceMax}`);
    }
    if (dateFilter && dateFilter !== "oricand") {
      if (dateFilter === "24h") {
        countQuery = countQuery.where(sql<SqlBool>`created_at >= datetime('now', '-1 day')`);
      } else if (dateFilter === "saptamana") {
        countQuery = countQuery.where(sql<SqlBool>`created_at >= datetime('now', '-7 days')`);
      }
    }
    if (verified) countQuery = countQuery.where(verifiedSeller);

    const countResult = await countQuery.executeTakeFirst();
    const total = parseInt(String(countResult?.count ?? "0"), 10);

    const listings = (await sortedQuery.limit(perPageClamped).offset(offset).execute()) as unknown as ListingRow[];

    return { listings, total };
  }

  private async _searchWithFts(
    q: string,
    category: string | undefined,
    priceMin: number | undefined,
    priceMax: number | undefined,
    dateFilter: "24h" | "saptamana" | "oricand" | undefined,
    verified: boolean | undefined,
    sort: "noi" | "pret_asc" | "pret_desc" | "relevanta" | undefined,
    _pageNumber: number,
    limit: number,
    offset: number,
    userId: string | undefined,
    ownerView: boolean,
    { fileFormat, licenseType }: FileFilters,
  ): Promise<{ listings: ListingRow[]; total: number }> {
    const ftsMatch = this.buildFtsQuery(q);

    const extraConditions: string[] = ["l.deleted_at IS NULL"];
    const extraParams: unknown[] = [];

    if (userId) {
      extraConditions.push("l.user_id = ?");
      extraParams.push(userId);
    }
    if (!(userId && ownerView)) {
      extraConditions.push("l.active = 1");
      extraConditions.push(expiryIs(">", undefined, "l.expires_at"));
    }

    if (category) {
      extraConditions.push("l.category = ?");
      extraParams.push(category);
    }

    if (fileFormat) {
      extraConditions.push("lower(l.file_format) = ?");
      extraParams.push(fileFormat.toLowerCase());
    }
    if (licenseType) {
      extraConditions.push("l.license_type = ?");
      extraParams.push(licenseType);
    }
    if (priceMin !== undefined) {
      extraConditions.push("coalesce(l.price_ron, 0) >= ?");
      extraParams.push(priceMin);
    }
    if (priceMax !== undefined) {
      extraConditions.push("coalesce(l.price_ron, 0) <= ?");
      extraParams.push(priceMax);
    }

    if (dateFilter && dateFilter !== "oricand") {
      if (dateFilter === "24h") {
        extraConditions.push("l.created_at >= datetime('now', '-1 day')");
      } else if (dateFilter === "saptamana") {
        extraConditions.push("l.created_at >= datetime('now', '-7 days')");
      }
    }

    const verifiedJoin = verified ? "INNER JOIN users u ON l.user_id = u.id AND u.phone_verified = 1" : "";

    const andExtra = extraConditions.length > 0 ? " AND " + extraConditions.join(" AND ") : "";

    let orderBy: string;
    if (sort === "pret_asc") {
      orderBy = "ORDER BY coalesce(l.price_ron, 0) ASC";
    } else if (sort === "pret_desc") {
      orderBy = "ORDER BY coalesce(l.price_ron, 0) DESC";
    } else if (sort === "noi") {
      orderBy = "ORDER BY l.created_at DESC";
    } else {
      orderBy = "ORDER BY bm25(listings_fts) ASC";
    }

    const dataSQL = `
      SELECT l.*
      FROM listings_fts
      INNER JOIN listings l ON listings_fts.listing_id = l.id
      ${verifiedJoin}
      WHERE listings_fts MATCH ?${andExtra}
      ${orderBy}
      LIMIT ? OFFSET ?
    `;

    const countSQL = `
      SELECT count(*) AS count
      FROM listings_fts
      INNER JOIN listings l ON listings_fts.listing_id = l.id
      ${verifiedJoin}
      WHERE listings_fts MATCH ?${andExtra}
    `;

    const [dataResult, countResult] = await Promise.all([
      this.db.executeQuery(CompiledQuery.raw(dataSQL, [ftsMatch, ...extraParams, limit, offset])),
      this.db.executeQuery(CompiledQuery.raw(countSQL, [ftsMatch, ...extraParams])),
    ]);

    const listings = (dataResult.rows ?? []) as ListingRow[];
    const countRow = countResult.rows?.[0] as { count?: number | string } | undefined;
    const total = parseInt(String(countRow?.count ?? "0"), 10);

    return { listings, total };
  }

  async getFeatured(): Promise<ListingRow[]> {
    return await this.db
      .selectFrom("listings")
      .selectAll()
      .leftJoin("users", "listings.user_id", "users.id")
      .where(sql<SqlBool>`listings.active = 1`)
      .where(sql.raw<SqlBool>(expiryIs(">", undefined, "listings.expires_at")))
      .orderBy("users.phone_verified", "desc")
      .orderBy("listings.created_at", "desc")
      .limit(8)
      .selectAll("listings")
      .execute();
  }

  async countActiveListings(userId: string): Promise<number> {
    const result = await this.db
      .selectFrom("listings")
      .select(sql<number | string>`count(*)`.as("count"))
      .where("user_id", "=", userId)
      .where(sql<SqlBool>`active = 1`)
      .where(sql.raw<SqlBool>(expiryIs(">")))
      .executeTakeFirst();

    return parseInt(String(result?.count ?? "0"), 10);
  }

  async getTotalDownloadsForUser(userId: string): Promise<number> {
    const result = await this.db
      .selectFrom("listings")
      .select(sql<number | string>`COALESCE(SUM(download_count), 0)`.as("total"))
      .where("user_id", "=", userId)
      .where(sql<SqlBool>`active = 1`)
      .where(sql.raw<SqlBool>(expiryIs(">")))
      .executeTakeFirst();

    return parseInt(String(result?.total ?? "0"), 10);
  }

  /** Listings the user published in the last 7 days, not counting `exceptId` (the one being published now). */
  async countWeeklyListings(userId: string, exceptId?: string): Promise<number> {
    return (await this.weeklyWindow(userId, exceptId)).count;
  }

  /** The weekly limit's window: how many listings, and when the oldest of them was published. */
  async weeklyWindow(userId: string, exceptId?: string): Promise<{ count: number; oldestPublishedAt: string | null }> {
    let query = this.db
      .selectFrom("listings")
      .select([sql<number | string>`count(*)`.as("count"), sql<string | null>`min(published_at)`.as("oldest")])
      .where("user_id", "=", userId)
      .where(sql<SqlBool>`published_at >= datetime('now', '-7 days')`);
    if (exceptId !== undefined) query = query.where("id", "<>", exceptId);
    const result = await query.executeTakeFirst();

    return { count: parseInt(String(result?.count ?? "0"), 10), oldestPublishedAt: result?.oldest ?? null };
  }

  async getRelated(listingId: string, category: string): Promise<ListingRow[]> {
    return await this.db
      .selectFrom("listings")
      .selectAll()
      .where("category", "=", category)
      .where("id", "!=", listingId)
      .where(sql<SqlBool>`active = 1`)
      .where(sql.raw<SqlBool>(expiryIs(">")))
      .orderBy("created_at", "desc")
      .limit(4)
      .execute();
  }

  async getSuggestTitles(q: string, limit: number = 20): Promise<string[]> {
    if (!q.trim()) return [];
    // `%` and `_` are searched for as typed.
    const prefix = `${q.replace(/[\\%_]/g, "\\$&")}%`;
    const results = (await this.db
      .selectFrom("listings")
      .select("title")
      .where(sql<SqlBool>`title LIKE ${prefix} ESCAPE '\\'`)
      .where("deleted_at", "is", null)
      .where(sql<SqlBool>`active = 1`)
      .where(sql.raw<SqlBool>(expiryIs(">")))
      .distinct()
      .limit(limit)
      .execute()) as Array<{ title: string }>;

    return results.map((r) => r.title);
  }

  async getImages(listingId: string): Promise<ListingImageRow[]> {
    return await this.db
      .selectFrom("listing_images")
      .selectAll()
      .where("listing_id", "=", listingId)
      .orderBy("position", "asc")
      .execute();
  }

  async getSeller(userId: string): Promise<SellerRow | undefined> {
    return await this.db
      .selectFrom("users")
      .select(["id", "display_name", "avatar_url", "phone_verified", "created_at"])
      .where("id", "=", userId)
      .executeTakeFirst();
  }

  async getDueExpiryReminders(): Promise<ExpiryReminderRow[]> {
    const querySQL = `
      SELECT
        l.id          AS listing_id,
        l.user_id     AS user_id,
        l.title       AS title,
        l.expires_at  AS expires_at,
        u.email       AS owner_email,
        u.display_name AS owner_display_name,
        '3zile'       AS reminder_type
      FROM listings l
      INNER JOIN users u ON l.user_id = u.id
      WHERE l.active = 1
        AND l.is_sample = 0
        AND ${expiryIs(">", undefined, "l.expires_at")}
        AND ${expiryIs("<=", "+3 days", "l.expires_at")}
        AND l.reminder_3day_sent_at IS NULL
        AND u.email_notifications = 1

      UNION ALL

      SELECT
        l.id          AS listing_id,
        l.user_id     AS user_id,
        l.title       AS title,
        l.expires_at  AS expires_at,
        u.email       AS owner_email,
        u.display_name AS owner_display_name,
        'azi'         AS reminder_type
      FROM listings l
      INNER JOIN users u ON l.user_id = u.id
      WHERE l.active = 1
        AND l.is_sample = 0
        AND ${expiryIs(">", undefined, "l.expires_at")}
        AND ${expiryIs("<=", "+1 day", "l.expires_at")}
        AND l.reminder_expiry_sent_at IS NULL
        AND u.email_notifications = 1
    `;

    const result = await this.db.executeQuery(CompiledQuery.raw(querySQL, []));

    return (result.rows ?? []) as unknown as ExpiryReminderRow[];
  }

  async markReminder3daySent(listingId: string): Promise<void> {
    await this.db
      .updateTable("listings")
      .set({ reminder_3day_sent_at: sql`datetime('now')` })
      .where("id", "=", listingId)
      .execute();
  }

  async markReminderExpirySent(listingId: string): Promise<void> {
    await this.db
      .updateTable("listings")
      .set({ reminder_expiry_sent_at: sql`datetime('now')` })
      .where("id", "=", listingId)
      .execute();
  }
}
