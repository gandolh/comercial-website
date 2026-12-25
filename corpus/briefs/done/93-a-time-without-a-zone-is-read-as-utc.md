# Task 93: A time without a zone is read as UTC

**Depends on:** none.

**Builder:** Sonnet: one function for a rule that is there twice already, and the places that miss it.

**Before you start:** run `brief-board guide`.

Filed 2026-12-24 from this repo's open todos, which the owner had read and asked to be built: stored data stays as it
is, and nothing a person sees changes without an approved drawing. The code was read again before filing. Line numbers
are from that day.

## Context

On a machine that isn't set to UTC, a listing can disappear hours before it ends. Its times are kept in two forms, and
the server reads
one of them as local time. In Romania a listing that ends within the next two or three hours answers "not found" on
its own page.

SQLite's own form, "2026-12-22 12:18:33", names no zone and means UTC. `new Date(...)` takes it as local time. The
listing's page, the
renewal and Activate read `expires_at` that way (`backend/app/src/features/listings/routes.ts:318`, `:463`, `:518`),
and so do the counts
and dates of the account (`backend/app/src/features/users/routes.ts:26-32`), the favourites
(`backend/app/src/features/favorites/routes.ts:30-36`) and the reminder's e-mail (`backend/app/src/lib/email.ts:182`).
Two places do it
right, each in its own way: `toTime` (`backend/app/src/features/orders/routes.ts:65-67`) and the weekly window
(`backend/app/src/features/users/routes.ts:261`). The page has the same rule in `serverDate`
(`frontend/src/core/lib/formatters.ts:13-16`). The searches are right too, since they compare inside SQLite.

The image and the compose file set no zone, so the deployed server runs in UTC and shows nothing wrong. It shows on a
developer's
machine with the seeds, and it would show on any server with a zone. Read in the code, not run.

## Decisions

All settled. None is open.

- **One function in `backend/app/src/lib/`** reads a stored time: the form without a zone is UTC, any other form says
  its own. It
  follows `serverDate`, so both sides have one rule.
- **Every place named above uses it,** the two right ones too, because three ways to read one column is how this came
  to be.
- **No stored time is rewritten.** Both forms stay in the database, and new rows are written as today.
- **The seeds keep their form.** They show the fault, and SQLite's defaults write the same form in real rows.
- **The deployed site behaves as today,** because its server runs in UTC.

## Files you OWN

- `backend/app/src/lib/` (the new function, its test, and `backend/app/src/lib/email.ts`)
- `backend/app/src/features/listings/routes.ts`, `backend/app/src/features/users/routes.ts`,
  `backend/app/src/features/favorites/routes.ts`, `backend/app/src/features/orders/routes.ts` (the reading of times),
and their tests
- `.claude/skills/verify-orders/` (only the sync that its skill asks for)

## Files you must NOT touch

- `backend/migrations/`, `backend/seed/`, `frontend/`, `backend/app/src/db/listings-store.ts`

## What to do

1. Search the server for every `new Date(` and `Date.parse(` on a stored value. The list above is from 2026-12-24.
2. Failing tests, run with the variable `TZ` set to `Europe/Bucharest`: a listing in SQLite's form that ends in one
   hour opens for a
   visitor, can be activated by its seller and counts as active; one that ended an hour ago doesn't.
3. The function and its callers.
4. Read `.claude/skills/verify-orders/SKILL.md` and follow it: two of the files are covered by the model.

## Acceptance

- The changed test files pass with `TZ` set to `Europe/Bucharest`, to `America/New_York` and to `UTC`.
- A server started from the checkout with `TZ=Europe/Bucharest`, a temporary database and the development seed: a
  listing moved to one
  hour before its end opens signed out. The outcome note has the answer before and after the change.
- No `new Date(` or `Date.parse(` on a stored value is left outside the function.
- `npm run check` exits 0.

## Outcome (2026-12-25)

- `storedDate` (`backend/app/src/lib/stored-date.ts`) follows `serverDate`: a date and an hour with no zone are UTC, any
  other form says its own. The listing's page, the renewal, Activate, the account's counts and dates, the week's window,
  the favourites, the dates of an order's files and the reminder's e-mail read through it. `toTime` and the three
  `toDate` readings are gone, and no other `new Date(` or `Date.parse(` on a stored value is left in the server.
- With `TZ=Europe/Bucharest`, a temporary database and the development seed, a listing moved to one hour before its end
  answered a signed-out `GET /listings/:id` with 404 "not found" before the change and answers 200 with its title after
  it. One that ended an hour ago answers 404 both times, and so it does in UTC.
- The tests set the zone themselves (UTC, Europe/Bucharest, America/New_York), so the gate sees the fault on any
  machine. They also pass with `TZ` set to each of the three from outside.
- The e-mail names the day in the server's zone, as before: in UTC the same day as today.
- The model of orders is unchanged, since it has no zones: every config gave its recorded result, then the sync.
- Deploy, the owner's: `node cli.ts piataro server` from vps-deploy. On the server, which runs in UTC, nothing changes.
