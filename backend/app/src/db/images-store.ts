import type { Insertable, Selectable } from "kysely";
import type { Db } from "./index.js";
import type { Database } from "./schema.js";
import { AppError } from "../lib/api-error.js";

type ImagesTable = Database["listing_images"];
export type NewImage = Omit<Insertable<ImagesTable>, "position">;

export const MAX_IMAGES = 10;

/**
 * Puts the picture after the listing's last one, unless the listing is full. One transaction, so uploads at once don't
 * take one position or pass the limit together.
 */
export async function appendImage(db: Db, image: NewImage): Promise<Selectable<ImagesTable>> {
  return db.transaction().execute(async (trx) => {
    const { count, max_pos } = await trx
      .selectFrom("listing_images")
      .select([trx.fn.countAll<number>().as("count"), trx.fn.max<number | null>("position").as("max_pos")])
      .where("listing_id", "=", image.listing_id)
      .executeTakeFirstOrThrow();
    if (count >= MAX_IMAGES) throw AppError.validation("maximum 10 images per listing");

    return trx
      .insertInto("listing_images")
      .values({ ...image, position: (max_pos ?? -1) + 1 })
      .returningAll()
      .executeTakeFirstOrThrow();
  });
}
