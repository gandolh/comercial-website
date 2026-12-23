import type { FastifyPluginAsyncZod } from "@fastify/type-provider-zod";
import { z } from "zod";
import { AppError } from "../../lib/api-error.js";
import type { OrdersTable } from "../../db/schema.js";
import { sql, type Selectable } from "kysely";
import { expiryIs } from "../../db/listings-store.js";
import { splitOrderAmount } from "../../lib/payout-fee.js";
import type { AppContext } from "../../context.js";
import { BundlesRepository } from "../../db/bundles-store.js";
import { FakePaymentProvider, canDownloadListing, isFree } from "./service.js";
import type { CheckoutResult, PaymentProvider } from "./service.js";
import { requireUserId } from "../../plugins/auth.js";

const psp: PaymentProvider = new FakePaymentProvider();

const CreateOrderSchema = z.object({
  listing_id: z.string().min(1),
  return_url: z.url().optional(),
  cancel_url: z.url().optional(),
});

const orderParamsSchema = z.object({ id: z.string() });

const orderSchema = z.object({
  id: z.string(),
  buyer_user_id: z.string(),
  listing_id: z.string(),
  seller_user_id: z.string(),
  amount_ron: z.number(),
  currency: z.string(),
  status: z.string(),
  provider: z.string(),
  provider_ref: z.string().nullable(),
  created_at: z.string(),
  paid_at: z.string().nullable(),
  listing_title: z.string().nullable(),
  listing_hidden: z.boolean(),
  listing_open: z.boolean(),
  files_updated_at: z.string().nullable(),
  children: z.array(z.object({ listing_id: z.string(), title: z.string() })),
});
const checkoutReplySchema = z.object({
  order: orderSchema,
  checkout_url: z.string().nullable(),
  already_paid: z.boolean(),
});
const markPaidReplySchema = z.object({ message: z.string(), order: orderSchema });

interface OrderedListing {
  title: string;
  hidden: boolean;
  /** Its page can be opened by others than the seller: active, not expired, not deleted. */
  open: boolean;
  filesUpdatedAt: string | null;
}

interface OrderedChild {
  listing_id: string;
  title: string;
  filesUpdatedAt: string | null;
}

/** An ISO string, or the text of SQLite's `datetime('now')`, which is UTC with no zone. */
function toTime(value: string): number {
  return Date.parse(value.includes("T") ? value : `${value.replace(" ", "T")}Z`);
}

/** When the files behind a paid order last changed, or null when the buyer paid after that. */
function filesUpdatedAfterPaying(
  row: Selectable<OrdersTable>,
  listing: OrderedListing | undefined,
  children: OrderedChild[],
): string | null {
  if (row.status !== "paid" || !row.paid_at) return null;
  let latest: string | null = null;
  for (const date of [listing?.filesUpdatedAt ?? null, ...children.map((child) => child.filesUpdatedAt)]) {
    if (date !== null && (latest === null || toTime(date) > toTime(latest))) latest = date;
  }
  return latest !== null && toTime(latest) > toTime(row.paid_at) ? latest : null;
}

function toOrderResponse(
  row: Selectable<OrdersTable>,
  listing: OrderedListing | undefined,
  children: OrderedChild[] = [],
) {
  return {
    id: row.id,
    buyer_user_id: row.buyer_user_id,
    listing_id: row.listing_id,
    seller_user_id: row.seller_user_id,
    amount_ron: row.amount_ron,
    currency: row.currency,
    status: row.status,
    provider: row.provider,
    provider_ref: row.provider_ref ?? null,
    created_at: row.created_at,
    paid_at: row.paid_at ?? null,
    listing_title: listing?.title ?? null,
    listing_hidden: listing?.hidden ?? false,
    listing_open: listing?.open ?? false,
    files_updated_at: filesUpdatedAfterPaying(row, listing, children),
    children: children.map(({ listing_id, title }) => ({ listing_id, title })),
  };
}

async function orderedListings(ctx: AppContext, listingIds: string[]): Promise<Map<string, OrderedListing>> {
  if (listingIds.length === 0) return new Map();
  const rows = await ctx.db
    .selectFrom("listings")
    .select(["id", "title", "active", "deleted_at", "files_updated_at"])
    .select(sql<number>`${sql.raw(expiryIs(">"))}`.as("unexpired"))
    .where("id", "in", listingIds)
    .execute();
  return new Map(
    rows.map((row) => [
      row.id,
      {
        title: row.title,
        hidden: row.deleted_at !== null,
        open: Boolean(row.active) && Boolean(row.unexpired) && row.deleted_at === null,
        filesUpdatedAt: row.files_updated_at,
      },
    ]),
  );
}

/** The children of a paid bundle order that its buyer may download, hidden bundle or not. */
async function downloadableChildren(ctx: AppContext, row: Selectable<OrdersTable>): Promise<OrderedChild[]> {
  if (row.status !== "paid") return [];
  const children = await new BundlesRepository(ctx.db).getBundleChildrenIncludingHidden(row.listing_id);
  const allowed: OrderedChild[] = [];
  for (const child of children) {
    if (await canDownloadListing(ctx, row.buyer_user_id, child))
      allowed.push({ listing_id: child.id, title: child.title, filesUpdatedAt: child.files_updated_at });
  }
  return allowed;
}

async function withTitle(ctx: AppContext, row: Selectable<OrdersTable>) {
  const listings = await orderedListings(ctx, [row.listing_id]);
  return toOrderResponse(row, listings.get(row.listing_id), await downloadableChildren(ctx, row));
}

export const ordersRoutes: FastifyPluginAsyncZod<AppContext> = async (app, ctx) => {
  app.post(
    "/orders",
    {
      preHandler: app.authenticate,
      schema: { body: CreateOrderSchema, response: { 200: checkoutReplySchema, 201: checkoutReplySchema } },
    },
    async (request, reply) => {
      const userId = requireUserId(request);
      const { listing_id: listingId, return_url, cancel_url } = request.body;

      const listing = await ctx.db
        .selectFrom("listings")
        .select(["id", "user_id", "title", "price_ron", "active", "files_updated_at"])
        .select(sql<number>`${sql.raw(expiryIs(">"))}`.as("unexpired"))
        .where("id", "=", listingId)
        .where("deleted_at", "is", null)
        .executeTakeFirst();
      if (!listing) throw AppError.notFound();
      if (!listing.active) throw AppError.validation("Anunțul nu este activ");
      if (isFree(listing.price_ron)) {
        throw AppError.validation("Anunțul este gratuit — descărcarea nu necesită plată");
      }
      if (listing.user_id === userId) {
        throw AppError.validation("Nu poți cumpăra propriul anunț");
      }

      const ordered = {
        title: listing.title,
        hidden: false,
        open: Boolean(listing.unexpired),
        filesUpdatedAt: listing.files_updated_at,
      };

      const existingOrder = await ctx.db
        .selectFrom("orders")
        .selectAll()
        .where("buyer_user_id", "=", userId)
        .where("listing_id", "=", listingId)
        .where("status", "in", ["pending", "paid"])
        .orderBy("created_at", "desc")
        .executeTakeFirst();

      if (existingOrder?.status === "paid") {
        return reply.status(200).send({
          order: toOrderResponse(existingOrder, ordered),
          checkout_url: null,
          already_paid: true,
        });
      }

      // After the paid order: its buyer keeps what they have. A waiting one is not paid for past the listing's date.
      if (!listing.unexpired) throw AppError.validation("Anunțul nu este activ");

      const baseUrl = ctx.config.publicBaseUrl ?? "http://localhost:5173";
      const returnUrl = return_url ?? `${baseUrl}/comenzi/confirmare`;
      const cancelUrl = cancel_url ?? `${baseUrl}/anunturi/${listingId}`;

      let orderId: string;
      if (existingOrder && existingOrder.status === "pending") {
        orderId = existingOrder.id;
        await ctx.db
          .updateTable("orders")
          .set({ amount_ron: listing.price_ron as number })
          .where("id", "=", orderId)
          .execute();
      } else {
        const insertResult = await ctx.db
          .insertInto("orders")
          .values({
            buyer_user_id: userId,
            listing_id: listingId,
            seller_user_id: listing.user_id,
            amount_ron: listing.price_ron as number,
            currency: "RON",
            status: "pending",
            provider: psp.name,
          })
          .returning("id")
          .executeTakeFirst();

        if (!insertResult?.id) throw AppError.internal();
        orderId = insertResult.id;
      }

      let checkoutResult: CheckoutResult;
      try {
        checkoutResult = await psp.createCheckout({
          orderId,
          amountRon: listing.price_ron as number,
          listingTitle: listing.title,
          returnUrl,
          cancelUrl,
        });
      } catch (err) {
        // The order goes on waiting: another tab may have paid it meanwhile, and the next press finds it.
        request.log.error({ err, orderId }, "could not open a checkout");
        throw AppError.internal();
      }

      await ctx.db
        .updateTable("orders")
        .set({ provider_ref: checkoutResult.providerRef })
        .where("id", "=", orderId)
        .execute();

      const order = await ctx.db.selectFrom("orders").selectAll().where("id", "=", orderId).executeTakeFirstOrThrow();

      return reply.status(201).send({
        order: toOrderResponse(order, ordered),
        checkout_url: checkoutResult.checkoutUrl,
        already_paid: false,
      });
    },
  );

  app.get(
    "/orders",
    { preHandler: app.authenticate, schema: { response: { 200: z.array(orderSchema) } } },
    async (request, reply) => {
      const userId = requireUserId(request);
      const rows = await ctx.db
        .selectFrom("orders")
        .selectAll()
        .where("buyer_user_id", "=", userId)
        .orderBy("created_at", "desc")
        .execute();
      const listings = await orderedListings(ctx, [...new Set(rows.map((row) => row.listing_id))]);
      const orders = [];
      for (const row of rows) {
        orders.push(toOrderResponse(row, listings.get(row.listing_id), await downloadableChildren(ctx, row)));
      }
      return reply.send(orders);
    },
  );

  app.get(
    "/orders/:id",
    { preHandler: app.authenticate, schema: { params: orderParamsSchema, response: { 200: orderSchema } } },
    async (request, reply) => {
      const userId = requireUserId(request);
      const { id } = request.params;
      const order = await ctx.db
        .selectFrom("orders")
        .selectAll()
        .where("id", "=", id)
        .where("buyer_user_id", "=", userId)
        .executeTakeFirst();
      if (!order) throw AppError.notFound();
      return reply.send(await withTitle(ctx, order));
    },
  );

  {
    app.post(
      "/orders/:id/mark-paid",
      {
        preHandler: app.authenticate,
        schema: { params: orderParamsSchema, response: { 200: markPaidReplySchema } },
      },
      async (request, reply) => {
        const userId = requireUserId(request);
        const { id } = request.params;

        const order = await ctx.db
          .selectFrom("orders")
          .selectAll()
          .where("id", "=", id)
          .where("buyer_user_id", "=", userId)
          .executeTakeFirst();

        if (!order) throw AppError.notFound();
        if (order.status === "paid") {
          return reply.send({ message: "Already paid", order: await withTitle(ctx, order) });
        }

        await ctx.db
          .updateTable("orders")
          .set({
            status: "paid",
            paid_at: new Date().toISOString(),
            platform_fee_ron: splitOrderAmount(order.amount_ron).feeRon,
            seller_net_ron: splitOrderAmount(order.amount_ron).netRon,
          })
          .where("id", "=", id)
          .execute();

        const updated = await ctx.db.selectFrom("orders").selectAll().where("id", "=", id).executeTakeFirstOrThrow();

        return reply.send({ message: "Marked as paid", order: await withTitle(ctx, updated) });
      },
    );
  }
};
