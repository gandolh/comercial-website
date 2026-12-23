import { AppError } from "../lib/api-error.js";
import type { Db } from "./index.js";
import type { ListingRow } from "./listings-store.js";

export class BundlesRepository {
  private db: Db;

  constructor(db: Db) {
    this.db = db;
  }

  /**
   * Replaces the bundle's listings; an empty list turns the bundle off. The rows are what its buyers paid for, so after
   * the first paid order a row may join them and none may leave.
   */
  async setBundleItems(bundleListingId: string, childIds: string[]): Promise<void> {
    await this.db.transaction().execute(async (trx) => {
      const within = new BundlesRepository(trx);
      if (childIds.length > 0) await within.assertCanHold(bundleListingId, childIds);

      const paidOrder = await trx
        .selectFrom("orders")
        .select("id")
        .where("listing_id", "=", bundleListingId)
        .where("status", "=", "paid")
        .executeTakeFirst();

      if (!paidOrder) {
        await trx.deleteFrom("bundle_items").where("bundle_listing_id", "=", bundleListingId).execute();
      } else if (childIds.length > 0) {
        // The seller no longer sees a deleted listing, so a list without it is not a removal: its row just stays.
        const current = await within.getBundleChildren(bundleListingId);
        if (current.some((child) => !childIds.includes(child.id))) {
          throw AppError.conflict(
            "Pachetul a fost cumpărat, așa că nu mai poți scoate anunțuri din el: cumpărătorii au plătit și pentru ele. " +
              "Poți adăuga altele.",
          );
        }
      }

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
        .onConflict((oc) =>
          oc
            .columns(["bundle_listing_id", "child_listing_id"])
            .doUpdateSet((eb) => ({ position: eb.ref("excluded.position") })),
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

  async getBundleChildren(bundleListingId: string): Promise<ListingRow[]> {
    return await this.children(bundleListingId).where("listings.deleted_at", "is", null).execute();
  }

  /** Like `getBundleChildren`, but with the children the seller later hid, which a buyer keeps. */
  async getBundleChildrenIncludingHidden(bundleListingId: string): Promise<ListingRow[]> {
    return await this.children(bundleListingId).execute();
  }

  /** A bundle holds its seller's listings only: a row that names another seller's listing counts for nothing. */
  private children(bundleListingId: string) {
    return this.db
      .selectFrom("bundle_items")
      .innerJoin("listings", "listings.id", "bundle_items.child_listing_id")
      .innerJoin("listings as bundle", "bundle.id", "bundle_items.bundle_listing_id")
      .selectAll("listings")
      .where("bundle_items.bundle_listing_id", "=", bundleListingId)
      .whereRef("listings.user_id", "=", "bundle.user_id")
      .orderBy("bundle_items.position", "asc");
  }

  async hasBundlePurchaseForChild(userId: string, childListingId: string): Promise<boolean> {
    const row = await this.db
      .selectFrom("bundle_items")
      .innerJoin("orders", "orders.listing_id", "bundle_items.bundle_listing_id")
      .innerJoin("listings as bundle", "bundle.id", "bundle_items.bundle_listing_id")
      .innerJoin("listings as child", "child.id", "bundle_items.child_listing_id")
      .select("orders.id")
      .where("bundle_items.child_listing_id", "=", childListingId)
      .whereRef("child.user_id", "=", "bundle.user_id")
      .where("orders.buyer_user_id", "=", userId)
      .where("orders.status", "=", "paid")
      .executeTakeFirst();
    return !!row;
  }
}
