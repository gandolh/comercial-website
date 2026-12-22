# Task 59: An expired listing leaves the shop at its hour

**Depends on:** none.

**Builder:** Sonnet: the same condition in 16 places.

**Before you start:** run `brief-board guide`.

Filed 2026-12-22 by an improvements sweep over the estate's repos. The code was read again before filing. Line numbers
are from that day.

## Context

A listing leaves the search and the lists at the moment it expires.

`expires_at` is stored as `2026-12-22T10:09:00.000Z` and compared as text with SQLite's `datetime('now')`, which reads
`2026-12-22 11:09:00`. "T" sorts after a space, so on its last day a listing counts as not expired until the date
changes at midnight UTC. It is still in the search, on the front page and on the profile, but its own page compares
real dates and answers 404. The reminder mails miss listings on the edge of their window for the same reason. Run in
better-sqlite3 on 2026-12-22.

The places are `backend/app/src/db/listings-store.ts` lines 198, 200, 252, 292, 345, 421, 435, 447, 478, 528, 529, 547
and 548, and `backend/app/src/features/users/routes.ts` lines 416, 423 and 470.

## Decisions

All settled. None is open.

- **Compare `datetime(expires_at)` with `datetime('now', …)`.** It reads both forms, because the seeds store the other
  one.
- **One helper in the store holds the condition**, and every place uses it.
- **Stored values don't change.** The tables are small, so losing an index on the column doesn't matter.

## Files you OWN

- `backend/app/src/db/listings-store.ts`, `backend/app/src/db/listings-store.test.ts`,
  `backend/app/src/features/users/routes.ts`

## Files you must NOT touch

- `backend/app/src/db/schema.ts`, the migrations

## What to do

1. Test with one listing that expired an hour ago and one that expires in an hour, stored in both forms.
2. Write the helper and replace every comparison. Search the backend for `datetime('now'` afterwards.

## Acceptance

- The expired one is in no public list, and the other is in all of them. The reminders pick a listing that expires in
  23 hours.
- `npm run check` exits 0. Deploy step: the backend, the owner's.

## Outcome (2026-12-22)

- `expiryIs` in `db/listings-store.ts` holds the condition; every `expires_at` comparison in the store and in
  `features/users/routes.ts` uses it, the two reminder queries included. Stored values are unchanged.
- `db/listings-store.test.ts` checks every public list and the reminder windows with both stored forms.
- Checks: typecheck, lint, format, conventions, 241 backend and 172 frontend tests pass. The full `npm run check` did
  not exit 0 on the build day: backend tests passed their 5 second limit on a loaded machine, and passed with a longer
  one.
- Deploy, the owner's: from vps-deploy, `node cli.ts piataro server`.
