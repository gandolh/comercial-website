import type { FastifyPluginAsyncZod } from "@fastify/type-provider-zod";
import { z } from "zod";
import { fixedValidationMessage } from "../../lib/api-error.js";
import type { AppContext } from "../../context.js";
import { ListingsRepository, type ListingRow } from "../../db/listings-store.js";
import { AssetsRepository } from "../../db/assets-store.js";
import { ReviewsRepository } from "../../db/reviews-store.js";
import {
  toListingCardResponse,
  toListingResponse,
  toListingDetailResponse,
  toSellerSummary,
  type ListingCardResponse,
  type ListingsPageResponse,
  type AssetResponse,
} from "./helpers.js";
import { AppError } from "../../lib/api-error.js";
import { canDownloadListing } from "../orders/index.js";
import { optionalUserId, requireUserId } from "../../plugins/auth.js";
import {
  listingCardSchema,
  listingDetailSchema,
  listingSchema,
  listingsPageSchema,
  sellerPhoneSchema,
} from "./schemas.js";

export const CreateListingRequestSchema = z
  .object({
    title: z.string().max(200),
    description: z.string(),
    price_ron: z.number().int().min(0).nullable().optional(),
    category: z.string().min(1),
    active: z.boolean().default(true),
  })
  .superRefine((v, ctx) => {
    if (!v.active) return;
    if (v.title.length < 5)
      ctx.addIssue({
        code: "too_small",
        minimum: 5,
        origin: "string",
        inclusive: true,
        path: ["title"],
        message: "title must have at least 5 characters",
      });
    if (v.description.length < 10)
      ctx.addIssue({
        code: "too_small",
        minimum: 10,
        origin: "string",
        inclusive: true,
        path: ["description"],
        message: "description must have at least 10 characters",
      });
  });

const UpdateListingRequestSchema = z.object({
  title: z.string().min(5).max(200).optional(),
  description: z.string().min(10).optional(),
  price_ron: z.number().int().min(0).nullable().optional(),
  category: z.string().min(1).optional(),
});

const ListingFiltersSchema = z.object({
  q: z.string().optional(),
  category: z.string().optional(),
  price_min: z.coerce.number().optional(),
  price_max: z.coerce.number().optional(),
  file_format: z.string().optional(),
  license_type: z.enum(["personal", "commercial", "extended"]).optional(),
  date: z.enum(["24h", "saptamana", "oricand"]).optional(),
  // Not z.coerce.boolean(), which reads "false" and "0" as true.
  verified: z
    .enum(["true", "1", "false", "0"])
    .transform((v) => v === "true" || v === "1")
    .optional(),
  sort: z.enum(["noi", "pret_asc", "pret_desc", "relevanta"]).optional(),
  page: z.coerce.number().int().min(1).default(1),
  per_page: z.coerce.number().int().min(1).max(50).default(12),
  user_id: z.string().optional(),
});

const SuggestQuerySchema = z.object({
  q: z.string(),
  limit: z.coerce.number().int().min(1).default(20),
});

const MyListingsQuerySchema = z.object({
  active: z
    .enum(["true", "false"])
    .transform((v) => v === "true")
    .optional(),
  expired: z
    .enum(["true", "false"])
    .transform((v) => v === "true")
    .optional(),
  page: z.coerce.number().int().min(1).default(1),
  per_page: z.coerce.number().int().min(1).max(50).default(12),
});

const idParamsSchema = z.object({ id: z.string() });

const invalidQuery = fixedValidationMessage("Invalid query parameters");
const invalidBody = fixedValidationMessage("Invalid request body");

export const listingsRoutes: FastifyPluginAsyncZod<AppContext> = async (app, ctx) => {
  const repo = new ListingsRepository(ctx.db);
  const assetsRepo = new AssetsRepository(ctx.db);
  const reviewsRepo = new ReviewsRepository(ctx.db);

  async function assertPublishable(listing: ListingRow, userId: string): Promise<void> {
    const user = await ctx.db.selectFrom("users").selectAll().where("id", "=", userId).executeTakeFirst();

    if (!user || !user.email_verified) {
      throw AppError.forbidden();
    }

    if (
      listing.title.length < 5 ||
      listing.title.length > 200 ||
      listing.description.length < 10 ||
      !listing.category
    ) {
      throw AppError.validation("Invalid listing data");
    }

    const assets = await ctx.db.selectFrom("listing_assets").selectAll().where("listing_id", "=", listing.id).execute();
    if (assets.length === 0) {
      throw AppError.validation("cel puțin un fișier descărcabil este necesar pentru publicare");
    }

    const weeklyCount = await repo.countWeeklyListings(userId, listing.id);
    if (weeklyCount >= 5) {
      throw AppError.rateLimit();
    }
  }

  /** A draft's 30 days start when it first goes live, not when it was created. */
  async function goLive(listing: ListingRow): Promise<ListingRow> {
    if (listing.published_at === null) {
      const expiresAt = new Date();
      expiresAt.setDate(expiresAt.getDate() + 30);
      await repo.setExpiry(listing.id, expiresAt);
    }
    return await repo.setActive(listing.id, true);
  }

  app.get(
    "/listings",
    {
      schema: { querystring: ListingFiltersSchema, response: { 200: listingsPageSchema } },
      schemaErrorFormatter: invalidQuery,
    },
    async (request, reply) => {
      const query = request.query;
      const viewerId = optionalUserId(request, ctx.config.jwtSecret);
      const ownerView = query.user_id !== undefined && query.user_id === viewerId;

      const { listings, total } = await repo.search(
        query.q,
        query.category,
        query.price_min,
        query.price_max,
        query.date,
        query.verified,
        query.sort,
        query.page,
        query.per_page,
        query.user_id,
        ownerView,
        { fileFormat: query.file_format, licenseType: query.license_type },
      );

      const cards: ListingCardResponse[] = [];
      for (const listing of listings) {
        const images = await repo.getImages(listing.id);
        const seller = await repo.getSeller(listing.user_id);
        if (seller) {
          const card = toListingCardResponse(listing, images, Boolean(seller.phone_verified), ctx.config);
          cards.push(card);
        }
      }

      const totalPages = Math.ceil(total / query.per_page);
      const response: ListingsPageResponse = {
        listings: cards,
        total_count: total,
        total_pages: totalPages,
        page: query.page,
      };

      return reply.send(response);
    },
  );

  app.get(
    "/me/listings",
    {
      preHandler: app.authenticate,
      schema: { querystring: MyListingsQuerySchema, response: { 200: listingsPageSchema } },
      schemaErrorFormatter: invalidQuery,
    },
    async (request, reply) => {
      const query = request.query;
      const userId = requireUserId(request);
      const { listings, total } = await repo.listByOwner(
        userId,
        {
          ...(query.active !== undefined ? { active: query.active } : {}),
          ...(query.expired !== undefined ? { expired: query.expired } : {}),
        },
        query.page,
        query.per_page,
      );
      const seller = await repo.getSeller(userId);
      const cards: ListingCardResponse[] = [];
      for (const listing of listings) {
        const images = await repo.getImages(listing.id);
        cards.push(toListingCardResponse(listing, images, Boolean(seller?.phone_verified), ctx.config));
      }
      const response: ListingsPageResponse = {
        listings: cards,
        total_count: total,
        total_pages: Math.ceil(total / query.per_page),
        page: query.page,
      };
      return reply.send(response);
    },
  );

  app.post(
    "/listings",
    {
      preHandler: app.authenticate,
      schema: { body: CreateListingRequestSchema, response: { 200: listingSchema } },
      schemaErrorFormatter: invalidBody,
    },
    async (request, reply) => {
      const userId = requireUserId(request);
      const body = request.body;

      const user = await ctx.db.selectFrom("users").selectAll().where("id", "=", userId).executeTakeFirst();

      if (!user) throw AppError.notFound();

      if (!user.email_verified) {
        throw AppError.forbidden();
      }

      if (body.active) {
        const weeklyCount = await repo.countWeeklyListings(userId);
        if (weeklyCount >= 5) {
          throw AppError.rateLimit();
        }
      }

      const listing = await repo.create(
        userId,
        body.title,
        body.description,
        body.price_ron ?? null,
        body.category,
        body.active,
      );

      return reply.send(toListingResponse(listing));
    },
  );

  app.get(
    "/listings/featured",
    { schema: { response: { 200: z.array(listingCardSchema) } } },
    async (request, reply) => {
      const listings = await repo.getFeatured();

      const cards: ListingCardResponse[] = [];
      for (const listing of listings) {
        const images = await repo.getImages(listing.id);
        const seller = await repo.getSeller(listing.user_id);
        if (seller) {
          const card = toListingCardResponse(listing, images, Boolean(seller.phone_verified), ctx.config);
          cards.push(card);
        }
      }

      return reply.send(cards);
    },
  );

  app.get(
    "/listings/suggest",
    {
      schema: { querystring: SuggestQuerySchema, response: { 200: z.array(z.string()) } },
      schemaErrorFormatter: invalidQuery,
    },
    async (request, reply) => {
      const { q, limit } = request.query;
      const suggestions = await repo.getSuggestTitles(q, limit);

      return reply.send(suggestions);
    },
  );

  app.get(
    "/listings/:id",
    { schema: { params: idParamsSchema, response: { 200: listingDetailSchema } } },
    async (request, reply) => {
      const { id } = request.params;
      const viewerId = optionalUserId(request, ctx.config.jwtSecret);

      const listing = await repo.getById(id);
      if (!listing) {
        throw AppError.notFound();
      }

      if (viewerId !== listing.user_id) {
        const expiresAt = typeof listing.expires_at === "string" ? new Date(listing.expires_at) : listing.expires_at;
        if (!listing.active || expiresAt <= new Date()) {
          throw AppError.notFound();
        }
      }

      await repo.incrementViewCount(id);

      const images = await repo.getImages(id);

      const assets = await assetsRepo.getAssetsByListingId(id);
      const assetResponses: AssetResponse[] = assets.map((asset) => ({
        id: asset.id,
        original_filename: asset.original_filename,
        file_size_bytes: asset.file_size_bytes,
        content_type: asset.content_type,
        position: asset.position,
      }));

      const seller = await repo.getSeller(listing.user_id);
      if (!seller) throw AppError.notFound();

      const [activeListingsCount, totalDownloads] = await Promise.all([
        repo.countActiveListings(listing.user_id),
        repo.getTotalDownloadsForUser(listing.user_id),
      ]);
      const sellerSummary = toSellerSummary(seller, activeListingsCount, ctx.config, totalDownloads);

      const reviewAggregate = await reviewsRepo.getAggregate(id);

      const detail = toListingDetailResponse(
        listing,
        images,
        sellerSummary,
        ctx.config,
        assetResponses,
        reviewAggregate.rating_avg,
        reviewAggregate.rating_count,
        await canDownloadListing(ctx, viewerId ?? "", listing),
      );

      return reply.send(detail);
    },
  );

  app.patch(
    "/listings/:id",
    {
      preHandler: app.authenticate,
      schema: { params: idParamsSchema, body: UpdateListingRequestSchema, response: { 200: listingSchema } },
      schemaErrorFormatter: invalidBody,
    },
    async (request, reply) => {
      const userId = requireUserId(request);
      const { id } = request.params;

      const listing = await repo.getById(id);
      if (!listing) throw AppError.notFound();

      if (listing.user_id !== userId) {
        throw AppError.forbidden();
      }

      const body = request.body;

      const updated = await repo.update(id, body.title, body.description, body.price_ron, body.category);

      return reply.send(toListingResponse(updated));
    },
  );

  app.delete(
    "/listings/:id",
    { preHandler: app.authenticate, schema: { params: idParamsSchema, response: { 200: z.object({}) } } },
    async (request, reply) => {
      const userId = requireUserId(request);
      const { id } = request.params;

      const listing = await repo.getById(id);
      if (!listing) throw AppError.notFound();

      if (listing.user_id !== userId) {
        throw AppError.forbidden();
      }

      const files = [
        ...(await repo.getImages(id)).map((image) => ({ storage: ctx.storage, key: image.s3_key })),
        ...(await assetsRepo.getAssetsByListingId(id)).map((asset) => ({
          storage: ctx.assetStorage,
          key: asset.s3_key,
        })),
      ];
      await repo.deleteOrHide(id);
      // A listing with an order is only hidden, and its buyers still download it.
      if (!(await repo.getByIdIncludingHidden(id))) {
        for (const { storage, key } of files) {
          // The rows are gone by now: a file left behind is harmless, so it doesn't make the answer an error.
          try {
            await storage.deleteObject(key);
          } catch (err) {
            request.log.error({ err, key }, "could not remove a deleted listing's file");
          }
        }
      }

      return reply.send({});
    },
  );

  app.post(
    "/listings/:id/publish",
    { preHandler: app.authenticate, schema: { params: idParamsSchema, response: { 200: listingSchema } } },
    async (request, reply) => {
      const userId = requireUserId(request);
      const { id } = request.params;

      const listing = await repo.getById(id);
      if (!listing) throw AppError.notFound();

      if (listing.user_id !== userId) {
        throw AppError.forbidden();
      }

      await assertPublishable(listing, userId);

      const updated = await goLive(listing);

      return reply.send(toListingResponse(updated));
    },
  );

  app.post(
    "/listings/:id/renew",
    { preHandler: app.authenticate, schema: { params: idParamsSchema, response: { 200: listingSchema } } },
    async (request, reply) => {
      const userId = requireUserId(request);
      const { id } = request.params;

      const listing = await repo.getById(id);
      if (!listing) throw AppError.notFound();

      if (listing.user_id !== userId) {
        throw AppError.forbidden();
      }

      const expiresAtDate = typeof listing.expires_at === "string" ? new Date(listing.expires_at) : listing.expires_at;
      const lastRenewalTime = new Date(expiresAtDate);
      lastRenewalTime.setDate(lastRenewalTime.getDate() - 30);

      const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
      if (lastRenewalTime > oneHourAgo) {
        throw AppError.rateLimit();
      }

      const newExpiresAt = new Date();
      newExpiresAt.setDate(newExpiresAt.getDate() + 30);

      const updated = await repo.setExpiry(id, newExpiresAt);

      return reply.send(toListingResponse(updated));
    },
  );

  app.post(
    "/listings/:id/deactivate",
    { preHandler: app.authenticate, schema: { params: idParamsSchema, response: { 200: listingSchema } } },
    async (request, reply) => {
      const userId = requireUserId(request);
      const { id } = request.params;

      const listing = await repo.getById(id);
      if (!listing) throw AppError.notFound();

      if (listing.user_id !== userId) {
        throw AppError.forbidden();
      }

      const updated = await repo.setActive(id, false);

      return reply.send(toListingResponse(updated));
    },
  );

  app.post(
    "/listings/:id/activate",
    { preHandler: app.authenticate, schema: { params: idParamsSchema, response: { 200: listingSchema } } },
    async (request, reply) => {
      const userId = requireUserId(request);
      const { id } = request.params;

      const listing = await repo.getById(id);
      if (!listing) throw AppError.notFound();

      if (listing.user_id !== userId) {
        throw AppError.forbidden();
      }

      if (listing.published_at === null) {
        await assertPublishable(listing, userId);
      } else {
        const expiresAt = typeof listing.expires_at === "string" ? new Date(listing.expires_at) : listing.expires_at;
        if (expiresAt <= new Date()) {
          throw AppError.conflict("listing has expired");
        }
      }

      const updated = await goLive(listing);

      return reply.send(toListingResponse(updated));
    },
  );

  app.get(
    "/listings/:id/related",
    { schema: { params: idParamsSchema, response: { 200: z.array(listingCardSchema) } } },
    async (request, reply) => {
      const { id } = request.params;

      const listing = await repo.getById(id);
      if (!listing) {
        throw AppError.notFound();
      }

      const related = await repo.getRelated(id, listing.category);

      const cards: ListingCardResponse[] = [];
      for (const item of related) {
        const images = await repo.getImages(item.id);
        const seller = await repo.getSeller(item.user_id);
        if (seller) {
          const card = toListingCardResponse(item, images, Boolean(seller.phone_verified), ctx.config);
          cards.push(card);
        }
      }

      return reply.send(cards);
    },
  );

  app.get(
    "/listings/:id/seller-phone",
    { preHandler: app.authenticate, schema: { params: idParamsSchema, response: { 200: sellerPhoneSchema } } },
    async (request, reply) => {
      const userId = requireUserId(request);
      const { id } = request.params;

      const listing = await repo.getById(id);
      if (!listing) throw AppError.notFound();

      if (listing.user_id === userId) {
        throw AppError.forbidden();
      }

      const seller = await ctx.db
        .selectFrom("users")
        .select("phone")
        .where("id", "=", listing.user_id)
        .executeTakeFirst();

      if (!seller || !seller.phone) {
        throw AppError.notFound();
      }

      return reply.send({ phone: seller.phone });
    },
  );
};
