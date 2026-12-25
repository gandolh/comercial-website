import { describe, expect, it } from "vitest";
import { locationPriceStepSchema, priceStepSchema } from "./schemas";

const NO_ANSWER = "Scrie un preț sau marchează anunțul ca gratuit.";
const NOT_VALID = "Preț invalid";
const NOT_WHOLE = "Prețul trebuie să fie un număr întreg";

describe.each([
  ["the wizard's price step", priceStepSchema],
  ["the edit page's price", locationPriceStepSchema],
])("%s", (_, schema) => {
  const messages = (input: { priceRon?: number | null; isFree: boolean }) =>
    (schema.safeParse(input).error?.issues ?? []).map((issue) => [issue.path.join("."), issue.message]);

  it.each([
    ["0", { priceRon: 0 }],
    ["no price", { priceRon: null }],
    ["no field", {}],
    ["a negative number", { priceRon: -5 }],
    ["a broken number", { priceRon: 12.5 }],
    ["a number that isn't one", { priceRon: Number.NaN }],
    ["50", { priceRon: 50 }],
  ])("lets a free listing pass with %s in the switched-off field", (_name, price) => {
    expect(messages({ ...price, isFree: true })).toEqual([]);
  });

  it.each([
    ["0", { priceRon: 0 }, [["priceRon", NOT_VALID]]],
    ["no price", { priceRon: null }, [["priceRon", NO_ANSWER]]],
    ["no field", {}, [["priceRon", NO_ANSWER]]],
    ["a negative number", { priceRon: -5 }, [["priceRon", NOT_VALID]]],
    ["a broken number", { priceRon: 12.5 }, [["priceRon", NOT_WHOLE]]],
    ["50", { priceRon: 50 }, []],
  ])("answers a listing that isn't free with %s as before", (_name, price, expected) => {
    expect(messages({ ...price, isFree: false })).toEqual(expected);
  });
});
