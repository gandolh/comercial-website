---
summary: Listing search on SQLite FTS5 with diacritics folding ("sablon" matches "șablon"), and which titles the search box suggests while someone types.
updated: 2026-12-23
---

# Search (FTS5, diacritics-folding)

Listing search uses SQLite **FTS5** with diacritics folding, so `"sablon"` matches `"șablon"` and
`"grafic"` matches `"grafică"`. Originated from todo `search-improvements`.

## How it works

- Migration `20260610010000_listings_fts.sql` creates a `listings_fts` virtual table over listing
  title + description with tokenizer `unicode61 remove_diacritics 2`, seeds it from existing listings,
  and installs INSERT/UPDATE/DELETE triggers so the index stays in sync automatically — no other module
  needs to know about it.
- `ListingsRepository.search()` in `db/listings-store.ts` splits into two paths: a filter-only Kysely query (no `q`) and an
  FTS-backed path (when `q` is present) joined back to `listings` with BM25 relevance ranking.
- Category/price filters and pagination work in both paths; `sort=relevanta` surfaces ranked results.
- Filter-only browse (no text query) keeps the original query path — no performance regression.

## Suggestions

`GET /listings/suggest?q=&limit=` gives the search box on the home page its titles, through `getSuggestTitles` in
`db/listings-store.ts`:

- It follows the search's rule: active, not expired (`expiryIs`), not hidden. That holds for the seller too.
- `limit` is 1 to 20, 20 when it is left out; anything else is 422.
- An empty `q` gives `[]`, and the popup stays shut until something is typed.
- It matches the start of the title as typed (`LIKE 'q%'`, with `%` and `_` taken as typed), without the diacritics folding above.

## Open questions

- FTS index covers title + description only — tags/category labels are not tokenized.
- BM25 weights are default (no field boosting).

## See also

- [listing](listing.md) — the searched entity
