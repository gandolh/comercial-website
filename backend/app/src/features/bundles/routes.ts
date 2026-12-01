import type { FastifyPluginAsyncZod } from "@fastify/type-provider-zod";
import { z } from "zod";
import { AppError } from "../../lib/api-error.js";
import type { AppContext } from "../../context.js";
import { BundlesRepository } from "../../db/bundles-store.js";
import { ListingsRepository } from "../../db/listings-store.js";
import { listingCardSchema, toListingCardResponse } from "../listings/index.js";
import { requireUserId } from "../../plugins/auth.js";

const SetBundleItemsSchema = z.object({
  child_listing_ids: z
    .array(z.string().min(1))
    .min(1, "Pachetul trebuie să conțină cel puțin un anunț copil")
    .max(50, "Pachetul poate conține cel mult 50 de anunțuri"),
});

const bundleParamsSchema = z.object({ id: z.string() });

const bundleItemsReplySchema = z.object({
  bundle_listing_id: z.string(),
  child_listing_ids: z.array(z.string()),
});

export const bundlesRoutes: FastifyPluginAsyncZod<AppContext> = async (app, ctx) => {
  const bundlesRepo = new BundlesRepository(ctx.db);
  const listingsRepo = new ListingsRepository(ctx.db);

  app.post(
    "/listings/:id/bundle-items",
    {
      preHandler: app.authenticate,
      schema: { params: bundleParamsSchema, body: SetBundleItemsSchema, response: { 200: bundleItemsReplySchema } },
    },
    async (request, reply) => {
      const userId = requireUserId(request);
      const { id: bundleId } = request.params;

      const { child_listing_ids: childIds } = request.body;

      const bundle = await listingsRepo.getById(bundleId);
      if (!bundle) throw AppError.notFound();
      if (bundle.user_id !== userId) throw AppError.forbidden();

      if (childIds.includes(bundleId)) {
        throw AppError.validation("Un pachet nu poate conține propriul anunț");
      }

      const childRows = await Promise.all(childIds.map((id) => listingsRepo.getById(id)));
      const missingIdx = childRows.findIndex((r) => !r);
      if (missingIdx !== -1) {
        throw AppError.validation(`Anunțul copil cu ID-ul '${childIds[missingIdx]}' nu a fost găsit`);
      }

      await bundlesRepo.setBundleItems(bundleId, childIds);

      return reply.status(200).send({
        bundle_listing_id: bundleId,
        child_listing_ids: childIds,
      });
    },
  );

  app.get(
    "/listings/:id/bundle-items",
    { schema: { params: bundleParamsSchema, response: { 200: z.array(listingCardSchema) } } },
    async (request, reply) => {
      const { id: bundleId } = request.params;

      const bundle = await listingsRepo.getById(bundleId);
      if (!bundle) throw AppError.notFound();

      const children = await bundlesRepo.getBundleChildren(bundleId);

      const cards = await Promise.all(
        children.map(async (child) => {
          const images = await listingsRepo.getImages(child.id);
          const seller = await listingsRepo.getSeller(child.user_id);
          const sellerVerified = Boolean(seller?.phone_verified);
          return toListingCardResponse(child, images, sellerVerified, ctx.config);
        }),
      );

      return reply.send(cards);
    },
  );
};
