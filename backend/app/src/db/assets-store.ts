import { sql } from "kysely";
import type { Db } from "./index.js";
import { wasOrdered } from "./listings-store.js";

export interface ListingAssetRow {
  id: string;
  listing_id: string;
  s3_key: string;
  original_filename: string;
  file_size_bytes: number;
  content_type: string;
  checksum_sha256: string | null;
  position: number;
  created_at: Date | string;
}

export interface DownloadRow {
  id: string;
  listing_id: string;
  user_id: string;
  asset_id: string | null;
  downloaded_at: Date | string;
}

export class AssetsRepository {
  private db: Db;

  constructor(db: Db) {
    this.db = db;
  }

  async getAssetsByListingId(listingId: string): Promise<ListingAssetRow[]> {
    return await this.db
      .selectFrom("listing_assets")
      .selectAll()
      .where("listing_id", "=", listingId)
      .orderBy("position", "asc")
      .execute();
  }

  async getAssetById(assetId: string): Promise<ListingAssetRow | undefined> {
    return await this.db.selectFrom("listing_assets").selectAll().where("id", "=", assetId).executeTakeFirst();
  }

  async createAsset(
    listingId: string,
    s3Key: string,
    originalFilename: string,
    fileSizeBytes: number,
    contentType: string,
    checksumSha256: string | null,
    position: number,
  ): Promise<ListingAssetRow> {
    return await this.db
      .insertInto("listing_assets")
      .values({
        listing_id: listingId,
        s3_key: s3Key,
        original_filename: originalFilename,
        file_size_bytes: fileSizeBytes,
        content_type: contentType,
        checksum_sha256: checksumSha256,
        position,
      })
      .returningAll()
      .executeTakeFirstOrThrow();
  }

  /**
   * Deletes the file's row, unless it is the last one of a listing that is active or was ordered. One statement is one
   * transaction, and it takes SQLite's write lock before it reads, so two deletes at once can't both see two files.
   */
  async deleteAssetUnlessNeeded(assetId: string, listingId: string): Promise<boolean> {
    const result = await this.db
      .deleteFrom("listing_assets")
      .where("id", "=", assetId)
      .where((eb) =>
        eb.or([
          eb.exists(
            eb
              .selectFrom("listing_assets as other")
              .select("other.id")
              .where("other.listing_id", "=", listingId)
              .where("other.id", "<>", assetId),
          ),
          eb.not(
            eb.or([
              eb.exists(eb.selectFrom("listings").select("id").where("id", "=", listingId).where("active", "=", 1)),
              wasOrdered(listingId),
            ]),
          ),
        ]),
      )
      .executeTakeFirst();

    return result.numDeletedRows > 0n;
  }

  async touchFilesUpdatedAt(listingId: string): Promise<void> {
    await this.db
      .updateTable("listings")
      .set({ files_updated_at: new Date().toISOString() })
      .where("id", "=", listingId)
      .execute();
  }

  async getMaxPositionForListing(listingId: string): Promise<number> {
    const result = await this.db
      .selectFrom("listing_assets")
      .select(sql<number>`COALESCE(MAX(position), -1)`.as("max_pos"))
      .where("listing_id", "=", listingId)
      .executeTakeFirst();

    return result?.max_pos ?? -1;
  }

  async countAssetsByListingId(listingId: string): Promise<number> {
    const result = await this.db
      .selectFrom("listing_assets")
      .select(sql<number>`COUNT(*)`.as("count"))
      .where("listing_id", "=", listingId)
      .executeTakeFirst();

    return Number(result?.count ?? 0);
  }

  async recordDownload(listingId: string, userId: string, assetId: string | null): Promise<DownloadRow> {
    return await this.db
      .insertInto("downloads")
      .values({
        listing_id: listingId,
        user_id: userId,
        asset_id: assetId,
      })
      .returningAll()
      .executeTakeFirstOrThrow();
  }

  async incrementListingDownloadCount(listingId: string): Promise<void> {
    await this.db
      .updateTable("listings")
      .set({ download_count: sql`download_count + 1` })
      .where("id", "=", listingId)
      .execute();
  }

  async getAssetByIdForListing(assetId: string, listingId: string): Promise<ListingAssetRow | undefined> {
    return await this.db
      .selectFrom("listing_assets")
      .selectAll()
      .where("id", "=", assetId)
      .where("listing_id", "=", listingId)
      .executeTakeFirst();
  }
}
