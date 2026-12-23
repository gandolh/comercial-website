import { AppError } from "../lib/api-error.js";
import type { Db } from "./index.js";
import type { ListingRow } from "./listings-store.js";

export class BundlesRepository {
  private db: Db;

  constructor(db: Db) {
    this.db = db;
  }

  /** Replaces the bundle's listings, and an empty list turns the bundle off. What was sold stays in `order_items`. */
  async setBundleItems(bundleListingId: string, childIds: string[]): Promise<void> {
    await this.db.transaction().execute(async (trx) => {
      if (childIds.length > 0) await new BundlesRepository(trx).assertCanHold(bundleListingId, childIds);

      await trx.deleteFrom("bundle_items").where("bundle_listing_id", "=", bundleListingId).execute();

      await trx
        .updateTable("listings")
        .set({ is_bundle: childIds.length > 0 ? 1 : 0 })
        .where("id", "=", bundleListingId)
        .execute();

      if (childIds.length === 0) return;

      await trx
        .insertInto("bundle_items")
        .values(
          childIds.map((childId, idx) => ({
            bundle_listing_id: bundleListingId,
            child_listing_id: childId,
            position: idx,
          })),
        )
        .execute();
    });
  }

  /** Every child is a listing of the bundle's seller, and no bundle is inside another. */
  private async assertCanHold(bundleListingId: string, childIds: string[]): Promise<void> {
    const children = await this.db
      .selectFrom("listings")
      .innerJoin("listings as bundle", "bundle.user_id", "listings.user_id")
      .select(["listings.id", "listings.title", "listings.is_bundle"])
      .where("bundle.id", "=", bundleListingId)
      .where("listings.id", "in", childIds)
      .where("listings.deleted_at", "is", null)
      .execute();

    const missing = childIds.find((id) => !children.some((child) => child.id === id));
    if (missing !== undefined) throw AppError.validation(`Anunțul copil cu ID-ul '${missing}' nu a fost găsit`);

    const inner = children.find((child) => child.is_bundle);
    if (inner) throw AppError.validation(`Un pachet nu poate conține alt pachet: „${inner.title}”`);

    const outer = await this.db
      .selectFrom("bundle_items")
      .innerJoin("listings", "listings.id", "bundle_items.bundle_listing_id")
      .innerJoin("listings as child", "child.id", "bundle_items.child_listing_id")
      .select("listings.title")
      .where("child.id", "=", bundleListingId)
      .whereRef("listings.user_id", "=", "child.user_id")
      .where("listings.is_bundle", "=", 1)
      .where("listings.deleted_at", "is", null)
      .executeTakeFirst();
    if (outer) {
      throw AppError.validation(`Anunțul face parte din pachetul „${outer.title}”, deci nu poate fi și el pachet`);
    }
  }

  /** What the seller sells now: a row that names a deleted listing, or another seller's, counts for nothing. */
  async getBundleChildren(bundleListingId: string): Promise<ListingRow[]> {
    return await this.db
      .selectFrom("bundle_items")
      .innerJoin("listings", "listings.id", "bundle_items.child_listing_id")
      .innerJoin("listings as bundle", "bundle.id", "bundle_items.bundle_listing_id")
      .selectAll("listings")
      .where("bundle_items.bundle_listing_id", "=", bundleListingId)
      .whereRef("listings.user_id", "=", "bundle.user_id")
      .where("listings.deleted_at", "is", null)
      .orderBy("bundle_items.position", "asc")
      .execute();
  }

  async hasBundlePurchaseForChild(userId: string, childListingId: string): Promise<boolean> {
    const row = await this.db
      .selectFrom("order_items")
      .innerJoin("orders", "orders.id", "order_items.order_id")
      .select("orders.id")
      .where("order_items.listing_id", "=", childListingId)
      .where("orders.buyer_user_id", "=", userId)
      .where("orders.status", "=", "paid")
      .executeTakeFirst();
    return !!row;
  }
}
