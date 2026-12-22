import type { Insertable, Selectable } from "kysely";
import type { Db } from "./index.js";
import type { Database } from "./schema.js";

type ImagesTable = Database["listing_images"];
export type NewImage = Omit<Insertable<ImagesTable>, "position">;

/** Puts the picture after the listing's last one. One transaction, so two uploads at once don't take one position. */
export async function appendImage(db: Db, image: NewImage): Promise<Selectable<ImagesTable>> {
  return db.transaction().execute(async (trx) => {
    const { max_pos } = await trx
      .selectFrom("listing_images")
      .select(trx.fn.max<number | null>("position").as("max_pos"))
      .where("listing_id", "=", image.listing_id)
      .executeTakeFirstOrThrow();

    return trx
      .insertInto("listing_images")
      .values({ ...image, position: (max_pos ?? -1) + 1 })
      .returningAll()
      .executeTakeFirstOrThrow();
  });
}
