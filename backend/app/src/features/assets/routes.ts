import "@fastify/multipart";
import type { FastifyPluginAsyncZod } from "@fastify/type-provider-zod";
import { sql } from "kysely";
import type { Selectable } from "kysely";
import { z } from "zod";
import { listingAssetKey } from "../../lib/storage.js";
import { AppError } from "../../lib/api-error.js";
import { attachmentDisposition } from "../../lib/content-disposition.js";
import { firstDownloadEmail } from "../../lib/email.js";
import type { ListingAssetsTable } from "../../db/schema.js";
import type { AppContext } from "../../context.js";
import { AssetsRepository } from "../../db/assets-store.js";
import { ListingsRepository } from "../../db/listings-store.js";
import { canDownloadListing as canDownload } from "../orders/index.js";
import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import path from "node:path";
import { optionalUserId, requireUserId } from "../../plugins/auth.js";

async function sendFirstDownloadNotification(ctx: AppContext, listingId: string, downloadCount: number): Promise<void> {
  if (downloadCount !== 1) return;

  try {
    const listing = await ctx.db
      .selectFrom("listings")
      .select(["title", "user_id"])
      .where("id", "=", listingId)
      .where("deleted_at", "is", null)
      .executeTakeFirst();

    if (!listing) return;

    const owner = await ctx.db
      .selectFrom("users")
      .select(["email", "display_name", "email_notifications"])
      .where("id", "=", listing.user_id)
      .executeTakeFirst();

    if (!owner) return;
    if (!owner.email_notifications) return;

    const msg = firstDownloadEmail({
      ownerEmail: owner.email,
      ownerName: owner.display_name,
      listingTitle: listing.title,
      listingId,
      downloadCount,
      unsubscribeUserId: listing.user_id,
      baseUrl: ctx.config.frontendBaseUrl,
    });

    await ctx.email.send(msg);
  } catch (err) {
    ctx.log.error({ err }, "failed to send the first-download notification");
  }
}

interface AssetResponse {
  id: string;
  listing_id: string;
  original_filename: string;
  file_size_bytes: number;
  content_type: string;
  position: number;
  created_at: string;
}

function toAssetResponse(
  asset: Omit<Selectable<ListingAssetsTable>, "created_at"> & { created_at: string | Date },
): AssetResponse {
  const createdAt = typeof asset.created_at === "string" ? asset.created_at : asset.created_at.toISOString();
  return {
    id: asset.id,
    listing_id: asset.listing_id,
    original_filename: asset.original_filename,
    file_size_bytes: asset.file_size_bytes,
    content_type: asset.content_type,
    position: asset.position,
    created_at: createdAt,
  };
}

const listingParamsSchema = z.object({ id: z.string() });
const assetParamsSchema = z.object({ id: z.string(), asset_id: z.string() });

const assetSchema = z.object({
  id: z.string(),
  listing_id: z.string(),
  original_filename: z.string(),
  file_size_bytes: z.number(),
  content_type: z.string(),
  position: z.number(),
  created_at: z.string(),
});

const assetMetadataSchema = z.object({
  id: z.string(),
  original_filename: z.string(),
  file_size_bytes: z.number(),
  content_type: z.string(),
  position: z.number(),
});

function getFileExtension(filename: string): string {
  const parts = filename.split(".");
  return parts.length > 1 ? (parts[parts.length - 1]?.toLowerCase() ?? "") : "";
}

export const assetsRoutes: FastifyPluginAsyncZod<AppContext> = async (app, ctx) => {
  const assetsRepo = new AssetsRepository(ctx.db);
  const listingsRepo = new ListingsRepository(ctx.db);

  function canDownloadListing(
    userId: string,
    listing: { id: string; price_ron: number | null; user_id: string; deleted_at: string | null },
  ): Promise<boolean> {
    return canDownload(ctx, userId, listing);
  }

  async function assertCanDownload(userId: string, listingId: string): Promise<void> {
    const listing = await listingsRepo.getByIdIncludingHidden(listingId);
    if (!listing) throw AppError.notFound();
    if (await canDownloadListing(userId, listing)) return;
    throw listing.deleted_at === null ? AppError.forbidden() : AppError.notFound();
  }

  app.post(
    "/listings/:id/assets",
    { preHandler: app.authenticate, schema: { params: listingParamsSchema, response: { 200: assetSchema } } },
    async (request, reply) => {
      const userId = requireUserId(request);
      const { id: listingId } = request.params;

      const listing = await listingsRepo.getById(listingId);
      if (!listing) throw AppError.notFound();
      if (listing.user_id !== userId) throw AppError.forbidden();

      const assetCount = await assetsRepo.countAssetsByListingId(listingId);
      if (assetCount >= 10) throw AppError.validation("Maxim 10 fișiere pe anunț");

      const data = await request.file();
      if (!data) throw AppError.validation("no file provided");

      const originalFilename = data.filename || "file";
      const contentType = data.mimetype || "application/octet-stream";
      const key = listingAssetKey(listingId, originalFilename);
      const { asset, nextPosition, fileSizeBytes } = await ctx.assetStorage.saveUpload(key, data.file, async () => {
        const { size } = await stat(ctx.assetStorage.absolutePath(key));
        const position = (await assetsRepo.getMaxPositionForListing(listingId)) + 1;
        const created = await assetsRepo.createAsset(
          listingId,
          key,
          originalFilename,
          size,
          contentType,
          null,
          position,
        );
        return { asset: created, nextPosition: position, fileSizeBytes: size };
      });

      if (nextPosition === 0) {
        const ext = getFileExtension(originalFilename);
        await listingsRepo.update(listingId, undefined, undefined, undefined, undefined, ext, fileSizeBytes);
      }
      await assetsRepo.touchFilesUpdatedAt(listingId);

      return reply.send(toAssetResponse(asset));
    },
  );

  app.delete(
    "/listings/:id/assets/:asset_id",
    { preHandler: app.authenticate, schema: { params: assetParamsSchema, response: { 200: z.object({}) } } },
    async (request, reply) => {
      const userId = requireUserId(request);
      const { id: listingId, asset_id: assetId } = request.params;

      const listing = await listingsRepo.getById(listingId);
      if (!listing) throw AppError.notFound();
      if (listing.user_id !== userId) throw AppError.forbidden();

      const asset = await assetsRepo.getAssetById(assetId);
      if (!asset || asset.listing_id !== listingId) throw AppError.notFound();
      if (!(await assetsRepo.deleteAssetUnlessNeeded(assetId, listingId))) {
        throw AppError.validation("Un anunț publicat sau cumpărat are nevoie de cel puțin un fișier");
      }
      // The row is gone by now: a file left behind is harmless, so it doesn't make the answer an error.
      try {
        await ctx.assetStorage.deleteObject(asset.s3_key);
      } catch (err) {
        request.log.error({ err, key: asset.s3_key }, "could not remove a deleted file");
      }

      // The listing page shows the first file's format and size, so they follow when the first file goes.
      const [first] = await assetsRepo.getAssetsByListingId(listingId);
      if (first && first.position > asset.position) {
        const ext = getFileExtension(first.original_filename);
        await listingsRepo.update(listingId, undefined, undefined, undefined, undefined, ext, first.file_size_bytes);
      }
      await assetsRepo.touchFilesUpdatedAt(listingId);

      return reply.send({});
    },
  );

  app.get(
    "/listings/:id/assets",
    { schema: { params: listingParamsSchema, response: { 200: z.array(assetMetadataSchema) } } },
    async (request, reply) => {
      const { id: listingId } = request.params;

      const listing = await listingsRepo.getByIdIncludingHidden(listingId);
      if (!listing) throw AppError.notFound();
      if (listing.deleted_at !== null) {
        const viewerId = optionalUserId(request, ctx.config.jwtSecret);
        if (viewerId === undefined || !(await canDownloadListing(viewerId, listing))) throw AppError.notFound();
      }

      const assets = await assetsRepo.getAssetsByListingId(listingId);

      return reply.send(
        assets.map((asset) => ({
          id: asset.id,
          original_filename: asset.original_filename,
          file_size_bytes: asset.file_size_bytes,
          content_type: asset.content_type,
          position: asset.position,
        })),
      );
    },
  );

  app.get(
    "/listings/:id/assets/:asset_id/download",
    { preHandler: app.authenticate, schema: { params: assetParamsSchema } },
    async (request, reply) => {
      const userId = requireUserId(request);
      const { id: listingId, asset_id: assetId } = request.params;

      await assertCanDownload(userId, listingId);

      const asset = await assetsRepo.getAssetByIdForListing(assetId, listingId);
      if (!asset) throw AppError.notFound();

      const filePath = path.join(ctx.config.assetsDir, asset.s3_key);
      const fileStat = await stat(filePath).catch(() => null);
      if (!fileStat) throw AppError.notFound();

      reply.header("Content-Disposition", attachmentDisposition(asset.original_filename));
      reply.header("Content-Type", asset.content_type);
      reply.header("Content-Length", fileStat.size);

      // Counted only now: a request that fails above was not a download.
      await assetsRepo.recordDownload(listingId, userId, asset.id);
      const updatedListing = await ctx.db
        .updateTable("listings")
        .set({ download_count: sql`download_count + 1` })
        .where("id", "=", listingId)
        .returning("download_count")
        .executeTakeFirst();

      const newDownloadCount = updatedListing?.download_count ?? 1;
      void sendFirstDownloadNotification(ctx, listingId, Number(newDownloadCount));

      return reply.send(createReadStream(filePath));
    },
  );
};
