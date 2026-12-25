import { z } from "zod";

export const detailsStepSchema = z.object({
  title: z.string().min(5, "Minimum 5 caractere").max(200, "Maximum 200 caractere"),
  description: z.string().min(10, "Minimum 10 caractere").max(5000, "Maximum 5000 caractere"),
});

const PRICE_OR_FREE = "Scrie un preț sau marchează anunțul ca gratuit.";

/** "Gratuit" switches the price field off, so a free listing's number isn't judged, whatever it is. */
const priceOrFree = z.discriminatedUnion("isFree", [
  z.object({ isFree: z.literal(true), priceRon: z.custom<number | null | undefined>().optional() }),
  z
    .object({
      isFree: z.literal(false),
      priceRon: z.number().int("Prețul trebuie să fie un număr întreg").positive("Preț invalid").nullable().optional(),
    })
    .refine((price) => price.priceRon != null, { message: PRICE_OR_FREE, path: ["priceRon"] }),
]);

export const priceStepSchema = priceOrFree;

export const reviewStepSchema = z.object({
  acceptsTerms: z.literal(true, {
    message: "Trebuie să confirmi că informațiile sunt corecte",
  }),
});

export const locationPriceStepSchema = priceOrFree;

export type DetailsStepInput = z.infer<typeof detailsStepSchema>;
export type PriceStepInput = z.infer<typeof priceStepSchema>;
export type ReviewStepInput = z.infer<typeof reviewStepSchema>;
export type LocationPriceInput = z.infer<typeof locationPriceStepSchema>;
