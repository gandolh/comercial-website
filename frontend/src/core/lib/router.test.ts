import { describe, expect, it } from "vitest";
import { parseSearch, stringifySearch } from "./router";

const ORDER_ID = "30000000000000000000000000000002";

describe("a list address", () => {
  it("carries a page number bare", () => {
    expect(stringifySearch({ pagina: "2" })).toBe("?pagina=2");
    expect(stringifySearch({ pagina: 2 })).toBe("?pagina=2");
  });

  it("carries the price bounds bare", () => {
    expect(stringifySearch({ pret_min: "100", pret_max: "5000" })).toBe("?pret_min=100&pret_max=5000");
  });

  it("is empty when nothing is set", () => {
    expect(stringifySearch({})).toBe("");
    expect(stringifySearch({ q: undefined, pagina: null })).toBe("");
  });

  it("reads every value back as text", () => {
    expect(parseSearch("?pagina=2&pret_min=100&verificat=true&x=1e5")).toEqual({
      pagina: "2",
      pret_min: "100",
      verificat: "true",
      x: "1e5",
    });
  });

  it("reads a 32-digit id back whole", () => {
    expect(parseSearch(`?order_id=${ORDER_ID}`)).toEqual({ order_id: ORDER_ID });
  });

  it("still opens an old quoted address", () => {
    expect(parseSearch("?pagina=%222%22&pret_max=%22500%22")).toEqual({ pagina: "2", pret_max: "500" });
  });

  it("keeps the quotes a visitor typed", () => {
    expect(parseSearch("?q=%22logo%22")).toEqual({ q: '"logo"' });
  });

  it("reads back what it wrote", () => {
    const searches = [
      { pagina: "2", pret_min: "100", pret_max: "5000" },
      { order_id: ORDER_ID, provider: "fake", status: "paid" },
      { q: "căni de ceai & farfurii", sortare: "pret_asc" },
      { q: '"logo"' },
      { next: `/comenzi/confirmare?order_id=${ORDER_ID}` },
      { format: ["zip", "pdf"] },
    ];
    for (const search of searches) {
      expect(parseSearch(stringifySearch(search))).toEqual(search);
    }
  });
});
