import type { AppContext } from "../../context.js";
import { BundlesRepository } from "../../db/bundles-store.js";

export interface CheckoutResult {
  checkoutUrl: string;
  providerRef: string;
}

export interface PaymentProvider {
  readonly name: string;
  createCheckout(order: {
    orderId: string;
    amountRon: number;
    listingTitle: string;
    returnUrl: string;
    cancelUrl: string;
  }): Promise<CheckoutResult>;
}

export class FakePaymentProvider implements PaymentProvider {
  readonly name = "fake";

  async createCheckout(order: {
    orderId: string;
    amountRon: number;
    listingTitle: string;
    returnUrl: string;
    cancelUrl: string;
  }): Promise<CheckoutResult> {
    const returnWithRef = `${order.returnUrl}?order_id=${order.orderId}&provider=fake&status=paid`;
    return {
      checkoutUrl: returnWithRef,
      providerRef: `fake_ref_${order.orderId}`,
    };
  }
}

export function isFree(priceRon: number | null | undefined): boolean {
  return priceRon == null || priceRon <= 0;
}

export async function hasPaidOrder(ctx: AppContext, userId: string, listingId: string): Promise<boolean> {
  const order = await ctx.db
    .selectFrom("orders")
    .select("id")
    .where("buyer_user_id", "=", userId)
    .where("listing_id", "=", listingId)
    .where("status", "=", "paid")
    .executeTakeFirst();
  return !!order;
}

export async function canDownloadListing(
  ctx: AppContext,
  userId: string,
  listing: { id: string; price_ron: number | null; user_id: string; deleted_at: string | null },
): Promise<boolean> {
  if (listing.deleted_at === null) {
    if (isFree(listing.price_ron)) return true;
    if (listing.user_id === userId) return true;
  }
  if (await hasPaidOrder(ctx, userId, listing.id)) return true;
  return new BundlesRepository(ctx.db).hasBundlePurchaseForChild(userId, listing.id);
}
