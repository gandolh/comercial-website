# Task 72: A table test over the routes that change a listing

**Depends on:** none.

**Builder:** Sonnet: one test file, no product code.

**Before you start:** run `brief-board guide`.

Filed 2026-12-22 by the second, deeper improvements sweep over the estate's repos. The code was read again before
filing. Line numbers are from that day.

## Context

Only the seller may change a listing, and only its two people may read a conversation. One table test now holds those
rules for every route.

The rules are in the code today, and nothing tests them. With all 16 checks removed in a copy (6 for the listing, 3
for its pictures, 2 for its files, 1 for its bundle, 4 for a conversation), all 140 backend tests still pass. Two
tests are named after bundle ownership (`backend/app/src/features/bundles/routes.test.ts:200-216`), but they compare
two strings and call no route. So a refactoring could drop a check and `npm run check` would stay green.

## Decisions

All settled. None is open.

- **One new file, `backend/app/src/features/ownership.test.ts`**, with a table: method, address, body, who may. Each
  line runs with a signed-in account that isn't the owner, or isn't part of the conversation. It expects 403 and an
  unchanged row.
- **A test reads the app's route list** and fails when a route under `/listings/:id` that changes something, or one
  under `/conversations/:id`, is missing from the table. A route that is open to every signed-in account stands in a
  short list beside it, each with its reason.
- **The two string tests go.**
- **No product code changes.** If a line fails, stop and report it instead of filing it in this repo.

## Files you OWN

- `backend/app/src/features/ownership.test.ts` (new), `backend/app/src/features/bundles/routes.test.ts` (the two
  tests)

## Files you must NOT touch

- Everything else

## What to do

1. Write the table and the check of the route list.
2. Take each check out by hand once, see the table fail, and put it back.

## Acceptance

- Removing any one of the 16 checks makes the table fail.
- A new route that changes a listing fails the test until it has a line.
- `npm run check` exits 0. Nothing to deploy.

## Outcome (2026-12-23)

- `backend/app/src/features/ownership.test.ts`: 16 lines, each sent by a verified account that is neither the seller nor
  in the conversation, expecting 403 and unchanged rows. A second test compares the table with the routes the app
  registers. The two tests that compared two constants are gone from the bundles' test file.
- Open to every signed-in account, each with its reason in the file: writing to a seller, and posting or deleting one's
  own review.
- Each of the 16 checks was taken out once, and the table failed each time. Publishing has a second guard behind its
  ownership check (the unverified-email one), so the test's accounts are verified.
- No product code changed. Nothing to deploy.
