import type { FastifyPluginAsyncZod } from "@fastify/type-provider-zod";
import { z } from "zod";
import { AppError } from "../../lib/api-error.js";
import type { AppContext } from "../../context.js";
import { ReviewsRepository } from "../../db/reviews-store.js";
import { hasPaidOrder } from "../orders/index.js";
import { requireUserId } from "../../plugins/auth.js";

const SubmitReviewSchema = z.object({
  rating: z.number().int().min(1).max(5),
  body: z.string().max(2000).nullable().optional(),
});

const listingParamsSchema = z.object({ id: z.string() });

const reviewSchema = z.object({
  id: z.string(),
  listing_id: z.string(),
  buyer_user_id: z.string(),
  buyer_display_name: z.string().nullable(),
  rating: z.number(),
  body: z.string().nullable(),
  created_at: z.string(),
  updated_at: z.string(),
});

const reviewsReplySchema = z.object({
  reviews: z.array(reviewSchema),
  rating_avg: z.number().nullable(),
  rating_count: z.number(),
});

function toReviewResponse(row: {
  id: string;
  listing_id: string;
  buyer_user_id: string;
  rating: number;
  body: string | null;
  created_at: string;
  updated_at: string;
  buyer_display_name?: string | null;
}) {
  return {
    id: row.id,
    listing_id: row.listing_id,
    buyer_user_id: row.buyer_user_id,
    buyer_display_name: row.buyer_display_name ?? null,
    rating: row.rating,
    body: row.body ?? null,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

export const reviewsRoutes: FastifyPluginAsyncZod<AppContext> = async (app, ctx) => {
  const repo = new ReviewsRepository(ctx.db);

  app.post(
    "/listings/:id/reviews",
    {
      preHandler: app.authenticate,
      schema: { params: listingParamsSchema, body: SubmitReviewSchema, response: { 201: reviewSchema } },
    },
    async (request, reply) => {
      const userId = requireUserId(request);
      const { id: listingId } = request.params;

      const listing = await ctx.db
        .selectFrom("listings")
        .select("id")
        .where("id", "=", listingId)
        .where("deleted_at", "is", null)
        .executeTakeFirst();
      if (!listing) throw AppError.notFound();

      const purchased = await hasPaidOrder(ctx, userId, listingId);
      if (!purchased) {
        throw AppError.forbidden();
      }

      const { rating, body } = request.body;

      const review = await repo.upsert(listingId, userId, rating, body ?? null);

      return reply.status(201).send(toReviewResponse(review));
    },
  );

  app.get(
    "/listings/:id/reviews",
    { schema: { params: listingParamsSchema, response: { 200: reviewsReplySchema } } },
    async (request, reply) => {
      const { id: listingId } = request.params;

      const listing = await ctx.db
        .selectFrom("listings")
        .select("id")
        .where("id", "=", listingId)
        .where("deleted_at", "is", null)
        .executeTakeFirst();
      if (!listing) throw AppError.notFound();

      const [reviews, aggregate] = await Promise.all([repo.listByListing(listingId), repo.getAggregate(listingId)]);

      return reply.send({
        reviews: reviews.map(toReviewResponse),
        rating_avg: aggregate.rating_avg !== null ? Number(aggregate.rating_avg.toFixed(2)) : null,
        rating_count: aggregate.rating_count,
      });
    },
  );

  app.delete(
    "/listings/:id/reviews/mine",
    { preHandler: app.authenticate, schema: { params: listingParamsSchema, response: { 204: z.null() } } },
    async (request, reply) => {
      const userId = requireUserId(request);
      const { id: listingId } = request.params;

      const existing = await repo.getByBuyerAndListing(userId, listingId);
      if (!existing) throw AppError.notFound();

      await repo.deleteByBuyerAndListing(userId, listingId);

      reply.code(204);
      return null;
    },
  );
};
