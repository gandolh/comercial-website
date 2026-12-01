import type { FastifyPluginAsyncZod } from "@fastify/type-provider-zod";
import { AppError } from "../../lib/api-error.js";
import { z } from "zod";

const companyDataSchema = z.object({
  cui: z.number(),
  denumire: z.string(),
  adresa: z.string(),
  nrRegCom: z.string(),
  scpTVA: z.boolean(),
  stare: z.string(),
});
type CompanyData = z.infer<typeof companyDataSchema>;

interface AnafFoundEntry {
  date_generale?: {
    cui?: number;
    denumire?: string;
    adresa?: string;
    nrRegCom?: string;
  };
  inregistrare_scop_Tva?: {
    scpTVA?: boolean;
  };
  stare_inregistrare?: {
    stare?: string;
  };
}

interface AnafApiResponse {
  found?: AnafFoundEntry[];
  notFound?: number[];
}

interface CacheEntry {
  data: CompanyData;
  expiresAt: number;
}

const CACHE_TTL_MS = 60 * 60 * 1000;
const cache = new Map<number, CacheEntry>();

function getCached(cui: number): CompanyData | null {
  const entry = cache.get(cui);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    cache.delete(cui);
    return null;
  }
  return entry.data;
}

function setCached(cui: number, data: CompanyData): void {
  cache.set(cui, { data, expiresAt: Date.now() + CACHE_TTL_MS });
}

const ANAF_URL = "https://webservicesp.anaf.ro/PlatitorTvaRest/api/v9/ws/tva";
const FETCH_TIMEOUT_MS = 8_000;

function todayString(): string {
  return new Date().toISOString().slice(0, 10);
}

async function fetchFromAnaf(cui: number): Promise<AnafApiResponse> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);

  try {
    const res = await fetch(ANAF_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify([{ cui, data: todayString() }]),
      signal: controller.signal,
    });

    if (!res.ok) {
      throw new AppError(502, `ANAF API returned HTTP ${res.status}`);
    }

    return (await res.json()) as AnafApiResponse;
  } catch (err) {
    if (err instanceof AppError) throw err;
    throw new AppError(502, "ANAF API unreachable", err);
  } finally {
    clearTimeout(timer);
  }
}

function parseCui(raw: string): number {
  const trimmed = raw.trim().toUpperCase();
  const digits = trimmed.startsWith("RO") ? trimmed.slice(2) : trimmed;

  if (!/^\d{2,10}$/.test(digits)) {
    throw AppError.validation("CUI invalid — trebuie să fie un număr de 2–10 cifre, opțional precedat de 'RO'");
  }

  return parseInt(digits, 10);
}

export const anafRoutes: FastifyPluginAsyncZod = async (app) => {
  app.get(
    "/anaf/company/:cui",
    { schema: { params: z.object({ cui: z.string() }), response: { 200: companyDataSchema } } },
    async (request, reply) => {
      const { cui: rawCui } = request.params;

      const cui = parseCui(rawCui);

      const cached = getCached(cui);
      if (cached) {
        return reply.send(cached);
      }

      const apiResp = await fetchFromAnaf(cui);

      if (Array.isArray(apiResp.notFound) && apiResp.notFound.includes(cui)) {
        throw AppError.notFound();
      }

      const entry = apiResp.found?.[0];
      if (!entry) {
        throw AppError.notFound();
      }

      const dg = entry.date_generale ?? {};
      const tva = entry.inregistrare_scop_Tva ?? {};
      const stare = entry.stare_inregistrare ?? {};

      const company: CompanyData = {
        cui: dg.cui ?? cui,
        denumire: dg.denumire ?? "",
        adresa: dg.adresa ?? "",
        nrRegCom: dg.nrRegCom ?? "",
        scpTVA: tva.scpTVA ?? false,
        stare: stare.stare ?? "",
      };

      setCached(cui, company);
      return reply.send(company);
    },
  );
};
