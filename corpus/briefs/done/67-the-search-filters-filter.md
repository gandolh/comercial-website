# Task 67: The search filters filter

**Depends on:** none. Task 59 changes the expiry lines of the same queries in `listings-store.ts`: build one after the
other.

**Builder:** Sonnet: two missing conditions, one rewritten one and a test table.

**Before you start:** run `brief-board guide`.

Filed 2026-12-22 by the second, deeper improvements sweep over the estate's repos. The code was read again before
filing. Line numbers are from that day.

## Context

Four of the filters on the search and category pages give a wrong answer. Two of them do nothing, one opens broken
cards, one hides free listings.

Measured on 2026-12-22 with three listings: a ZIP, a PDF and a free PSD.

- **"Format fișier" and "Tip licență" do nothing.** The page sends `file_format` and `license_type`
  (`frontend/src/app/modules/categories/services/listings.ts:55-56`). `ListingFiltersSchema`
  (`backend/app/src/features/listings/routes.ts:65-76`) doesn't know them, so they are dropped. `?file_format=pdf`
  returns all three listings and the count says 3.
- **"Autor verificat" returns the seller's id instead of the listing's.** Without a search word, the query joins
  `users` under `selectAll()` (`backend/app/src/db/listings-store.ts:248` and `:275`), so `users.id` and
  `users.created_at` overwrite the listing's. Every card links to a page that doesn't exist, has no picture, and shows
  the day the seller joined. Together with "Ultimele 24 ore" or "Ultima săptămână" the answer is a 500, because
  `created_at` is ambiguous. With a search word it works, through the other query.
- **A price limit hides free listings.** A listing with no price is free, but `price_ron <= 50` is never true for a
  missing price.

No test notices when the verified or the price condition is removed. `frontend/e2e/filters.spec.ts` checks only the
address bar.

## Decisions

All settled. None is open.

- **`file_format` and `license_type` join the schema and both queries**, the plain one and the one with a search word,
  for the rows and for the count. The format is compared in lower case. An unknown licence answers 422, as an unknown
  `date` does.
- **The verified condition becomes a subquery** (`user_id in (select id from users where phone_verified = 1)`), so no
  column of `users` reaches the row.
- **A missing price counts as 0** in the price conditions and in the price sort.
- **The page, its chips and its address don't change.**

## Files you OWN

- `backend/app/src/features/listings/routes.ts` (the filter schema and the search route),
  `backend/app/src/db/listings-store.ts` (`search` and `_searchWithFts`), their tests

## Files you must NOT touch

- `frontend/src/app/modules/categories/`, the `expires_at` conditions (task 59)

## What to do

1. Write a table test over `GET /listings`: each filter alone, each with a search word, verified with each date and
   each sort. Check the ids, `total_count` and `posted_at`.
2. Fix the schema and the two queries.

## Acceptance

- Each filter returns exactly the listings it names, with their own ids, and the count agrees.
- `verified=true&date=24h` answers 200.
- `npm run check` exits 0. Deploy step: the API, the owner's.

## Outcome (2026-12-22)

- `GET /listings` takes `file_format` (compared in lower case) and `license_type` (`personal`, `commercial`,
  `extended`; anything else is a 422), in both queries, for the rows and the count.
- The verified filter is a subquery on `users`, so no column of `users` reaches a listing's row.
- A listing with no price counts as 0 in the price limits and the price sort.
- `features/listings/search.test.ts` is the table: each filter alone and with a search word, verified with each date
  and each sort. 27 of its rows fail on the old store.
- Not changed: `verified=false` still reads as true (`z.coerce.boolean`); the page never sends it.
- Deploy, the owner's: from vps-deploy, `node cli.ts piataro server`.
