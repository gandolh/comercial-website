import type { FilterState } from "../types";
import { FORMAT_OPTIONS, LICENSE_OPTIONS } from "../types";

export const PRICE_MAX = 100_000;

export const DATE_OPTIONS = [
  { value: "oricand", label: "Oricând" },
  { value: "24h", label: "Ultimele 24 ore" },
  { value: "saptamana", label: "Ultima săptămână" },
] as const;

export const SORT_OPTIONS = [
  { value: "noi", label: "Cele mai noi" },
  { value: "pret_asc", label: "Preț: mic la mare" },
  { value: "pret_desc", label: "Preț: mare la mic" },
  { value: "relevanta", label: "Relevanță" },
];

export type FilterValues = Pick<FilterState, "licenta" | "format" | "pret_min" | "pret_max" | "data" | "verificat">;

export function pickValues(filters: FilterState): FilterValues {
  const { licenta, format, pret_min, pret_max, data, verificat } = filters;
  return { licenta, format, pret_min, pret_max, data, verificat };
}

export const EMPTY_VALUES: FilterValues = {
  licenta: null,
  format: null,
  pret_min: null,
  pret_max: null,
  data: "oricand",
  verificat: false,
};

export function formatRON(v: number) {
  return v >= PRICE_MAX ? `${PRICE_MAX.toLocaleString("ro-RO")}+ RON` : `${v.toLocaleString("ro-RO")} RON`;
}

export function priceRangeText(min: number | null, max: number | null) {
  return `${formatRON(min ?? 0)} – ${formatRON(max ?? PRICE_MAX)}`;
}

function labelOf(options: readonly { value: string; label: string }[], value: string | null) {
  return options.find((o) => o.value === (value ?? ""))?.label ?? value ?? "";
}

export interface ActiveFilter {
  key: string;
  group: string;
  value: string;
  clear: Partial<FilterState>;
}

export function activeFilters(f: FilterValues): ActiveFilter[] {
  const list: ActiveFilter[] = [];
  if (f.licenta) {
    list.push({
      key: "licenta",
      group: "Tip licență",
      value: labelOf(LICENSE_OPTIONS, f.licenta),
      clear: { licenta: null },
    });
  }
  if (f.format) {
    list.push({
      key: "format",
      group: "Format fișier",
      value: labelOf(FORMAT_OPTIONS, f.format),
      clear: { format: null },
    });
  }
  if (f.data !== "oricand") {
    list.push({
      key: "data",
      group: "Data publicării",
      value: labelOf(DATE_OPTIONS, f.data),
      clear: { data: "oricand" },
    });
  }
  if (f.pret_min !== null || f.pret_max !== null) {
    list.push({
      key: "pret",
      group: "Preț (RON)",
      value: priceRangeText(f.pret_min, f.pret_max),
      clear: { pret_min: null, pret_max: null },
    });
  }
  if (f.verificat) {
    list.push({ key: "verificat", group: "Autor verificat", value: "Autor verificat", clear: { verificat: false } });
  }
  return list;
}
