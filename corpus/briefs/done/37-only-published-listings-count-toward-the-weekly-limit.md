# Task 37: Only published listings count toward the weekly limit, and the sign-in check ignores case

**Depends on:** 36 (`isSignInPath` in `frontend/src/core/lib/sign-in.ts` came from it).
**Builder:** Sonnet: a small store and route change with a migration, and a one-line frontend fix.
**Before you start:** run `brief-board guide` ([corpus/CLAUDE.md](../../CLAUDE.md)).

Filed 2026-12-09 from the todo [drafts count toward the weekly limit](../../todos/drafts-count-toward-the-weekly-limit.md)
and a finding of brief 36's builder. After this brief, a seller can publish 5 listings a week as
[business-rules.md](../../wiki/business-rules.md) says, abandoned drafts use up nothing, and `next=/Autentificare`
no longer returns to the sign-in form.

## Context

Checked against the code on 2026-12-09.

- `countWeeklyListings` ([`backend/app/src/db/listings-store.ts:443`](../../../backend/app/src/db/listings-store.ts))
  counts every listing the user created in the last 7 days (`created_at`), drafts included.
- The publish route ([`routes.ts:410`](../../../backend/app/src/features/listings/routes.ts)) calls it with the draft
  itself already in the count and refuses at `>= 5`, so with 4 listings created that week the fifth is refused: 4 a week
  at most. `POST /listings` with `active: true` (`routes.ts:220`) uses the same count.
- Nothing stores when a listing was published. `setActive` (`listings-store.ts:125`) only flips `active`; the activate
  route (`routes.ts:493`) re-activates a deactivated listing with no limit check.
- `isSignInPath` (`frontend/src/core/lib/sign-in.ts:5`) compares case-sensitively; the router matches routes
  case-insensitively, so `next=/Autentificare` still returns to the form.
- `CLAUDE.md:76` and `.claude/rules/web.md:34` say the frontend has two vitest files; it has eight.

## Decisions

All settled, none open. The controller's calls (2026-12-09), quoted:

- "The weekly limit counts the user's listings PUBLISHED in the last 7 days, not counting the one being published now.
  Drafts never count. This is the rule corpus/wiki/business-rules.md already states (5 a week)."
- "If 'published at' isn't stored today, use the timestamp the publish route sets. If there is none, add the column in
  a migration that backfills existing published rows from their created time, and say so."
- "Route tests: a fifth listing in a week publishes; a sixth is refused; abandoned drafts don't use up the week. See
  them fail first."
- "`isSignInPath` is case-insensitive, with a unit test seen failing first. Update CLAUDE.md:76 and
  .claude/rules/web.md:34 (eight vitest files)."
- "Deploy: `node cli.ts piataro all` from vps-deploy."

The builder's technical calls:

- **No timestamp exists, so a column is added**: `listings.published_at TEXT`, nullable, in
  `backend/migrations/20261209010000_listings_published_at.sql`. It backfills every row with `active = 1` from
  `created_at`. A listing deactivated before today has no recorded publish time and stays null, so it doesn't count.
- **Set once.** `published_at` is written (`datetime('now')`, the format `created_at` uses) when a listing is created
  with `active: true`, and in `setActive(id, true)` only where it is still null. Deactivating and re-activating does not
  move it and does not use a second slot. The activate route keeps having no limit check (as today).
- **The count** is the user's listings with `published_at >= datetime('now', '-7 days')`, whether active or not (taking a
  listing down does not give the slot back), excluding the listing being published (`id <> ?`; none on create).
  `countWeeklyListings(userId, exceptId?)`.
- **The limit stays `>= 5` on the count without the current listing**, so the fifth publishes and the sixth gets 429.
- **`getOldestWeeklyListing`** has no caller and is left alone.

## Steps

1. Tests first: in `backend/app/src/features/listings/routes.test.ts`, a verified user via the test app: four published
   plus one draft, publish the draft (200, with a file asset added); then a sixth draft, publish (429); and a user with
   five unpublished drafts publishes one (200). Run them on today's code and see them fail.
2. Migration, `ListingsTable.published_at` in `schema.ts`, `ListingRow`, `create`, `setActive`, `countWeeklyListings`;
   the publish route passes its own id, the create route passes none.
3. `isSignInPath` lowercases the path before comparing; a unit test in `sign-in.test.ts` (`/Autentificare`,
   `/AUTENTIFICARE/ward`) seen failing first.
4. `CLAUDE.md` and `.claude/rules/web.md`: eight vitest files.

## Files you OWN

`backend/migrations/20261209010000_listings_published_at.sql`, `backend/app/src/db/schema.ts`,
`backend/app/src/db/listings-store.ts`, `backend/app/src/features/listings/routes.ts` and `routes.test.ts`,
`frontend/src/core/lib/sign-in.ts` and `sign-in.test.ts`, `CLAUDE.md`, `.claude/rules/web.md`, and the corpus files.

## Acceptance

- The new route tests and the sign-in test failed before the change and pass after.
- `npm run check` exits 0.
- A migrated database has `published_at = created_at` on every active row.

## Owner steps

`node cli.ts piataro all` from vps-deploy (the backend migrates at start).

## Outcome (2026-12-09)

Built as written. The migration adds `listings.published_at` (no publish time was stored before) and backfills the
rows with `active = 1` from `created_at`; the migration's SQL was run on a scratch table to check that. Three route
tests (fifth publishes and sixth is refused, five drafts leave the week free, an old publish frees a slot): two failed
on the old code with 429 where 200 was expected, the third needs the new column. The sign-in test failed on the old
`isSignInPath` first. The full check exits 0; no e2e run (nothing in a flow changed).
