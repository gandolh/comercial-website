import type { Db } from "./index.js";
import type { ListingRow } from "./listings-store.js";

export interface BundleItemRow {
  bundle_listing_id: string;
  child_listing_id: string;
  position: number;
}

export class BundlesRepository {
  private db: Db;

  constructor(db: Db) {
    this.db = db;
  }

  async setBundleItems(bundleListingId: string, childIds: string[]): Promise<void> {
    await this.db.updateTable("listings").set({ is_bundle: 1 }).where("id", "=", bundleListingId).execute();

    await this.db.deleteFrom("bundle_items").where("bundle_listing_id", "=", bundleListingId).execute();

    if (childIds.length === 0) return;

    await this.db
      .insertInto("bundle_items")
      .values(
        childIds.map((childId, idx) => ({
          bundle_listing_id: bundleListingId,
          child_listing_id: childId,
          position: idx,
        })),
      )
      .execute();
  }

  async getBundleChildren(bundleListingId: string): Promise<ListingRow[]> {
    return await this.db
      .selectFrom("bundle_items")
      .innerJoin("listings", "listings.id", "bundle_items.child_listing_id")
      .selectAll("listings")
      .where("bundle_items.bundle_listing_id", "=", bundleListingId)
      .where("listings.deleted_at", "is", null)
      .orderBy("bundle_items.position", "asc")
      .execute();
  }

  /** Like `getBundleChildren`, but with the children the seller later hid, which a buyer keeps. */
  async getBundleChildrenIncludingHidden(bundleListingId: string): Promise<ListingRow[]> {
    return await this.db
      .selectFrom("bundle_items")
      .innerJoin("listings", "listings.id", "bundle_items.child_listing_id")
      .selectAll("listings")
      .where("bundle_items.bundle_listing_id", "=", bundleListingId)
      .orderBy("bundle_items.position", "asc")
      .execute();
  }

  async hasBundlePurchaseForChild(userId: string, childListingId: string): Promise<boolean> {
    const row = await this.db
      .selectFrom("bundle_items")
      .innerJoin("orders", "orders.listing_id", "bundle_items.bundle_listing_id")
      .select("orders.id")
      .where("bundle_items.child_listing_id", "=", childListingId)
      .where("orders.buyer_user_id", "=", userId)
      .where("orders.status", "=", "paid")
      .executeTakeFirst();
    return !!row;
  }
}
