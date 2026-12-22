# Task 60: A listing keeps a cover when its first picture goes

**Depends on:** none.

**Builder:** Sonnet: one transaction.

**Before you start:** run `brief-board guide`.

Filed 2026-12-22 by an improvements sweep over the estate's repos. The code was read again before filing. Line numbers
are from that day.

## Context

The first picture of a listing is its cover. When the seller deletes it, the next one becomes the cover.

The delete route (`backend/app/src/features/images/routes.ts:170-203`) removes the row and leaves the others at
positions 1 and 2. Cards, favourites, messages and the profile look for position 0, so they show no picture. The
editor renumbers on its own (`frontend/src/app/modules/listings/components/ImageGalleryEditor.tsx:39-43`), so the
seller sees a cover and can't tell. Only reordering by hand repairs it.

## Decisions

All settled. None is open.

- **The route renumbers the remaining pictures** in the same transaction as the delete, with the two-pass update the
  reorder route already has.
- **A migration repairs the listings that have no position 0 today**, keeping the order.
- **The readers stay as they are.**

## Files you OWN

- `backend/app/src/features/images/routes.ts`, `backend/app/src/features/images/routes.test.ts`, one new migration

## Files you must NOT touch

- The frontend

## What to do

1. Test: three pictures, delete the first, then read the listing's card.
2. Share the two-pass update between the two routes, and write the migration with a test.

## Acceptance

- The card shows the second picture, and positions are 0 and 1.
- `npm run check` exits 0. Deploy step: the backend, the owner's.

## Outcome (2026-12-22)

- The delete route removes the row and renumbers the rest from 0 in one transaction, with the two-pass update it now
  shares with the reorder route (`renumberImages` in `features/images/routes.ts`).
- `backend/migrations/20261222000000_listing_image_covers.sql` renumbers the listings that have pictures and none at
  position 0, keeping their order. A listing with no pictures, or with a picture at 0 (a gap further on included), is
  not touched. Running it again changes nothing.
- Checks: the images tests and `check:fast`.
- Deploy, the owner's: from vps-deploy, `node cli.ts piataro server`.
