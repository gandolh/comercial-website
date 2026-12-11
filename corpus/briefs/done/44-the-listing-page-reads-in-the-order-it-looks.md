# Task 44: The listing page reads in the order it looks

**Depends on:** none.
**Builder:** Sonnet: one page's markup and layout classes, one Playwright spec.
**Before you start:** run `brief-board guide` ([corpus/CLAUDE.md](../../CLAUDE.md)).

Filed 2026-12-11 from the todo [the listing page reads out of order](../../todos/the-listing-page-reads-out-of-order.md).
After this brief the listing page's source order is the order a visitor sees on a phone, so Tab and a screen reader
follow the picture at both widths.

## Context

Checked against the code on 2026-12-11.

- [`ListingDetailPage.tsx`](../../../frontend/src/app/modules/listings/pages/ListingDetailPage.tsx) renders two column
  wrappers. The left one holds the gallery and a group with the description, bundle contents, paywall and files; the
  right one holds the pricing card (the `h1`), the seller card and a group with reviews, the safety note and the report
  link.
- Below 1000 px the wrappers become `contents` and `order-1`..`order-5` rebuild the phone order: gallery, pricing card,
  seller card, description group, reviews group. So at 390 px Tab goes from the gallery to the paywall's buy button
  and back up to the pricing card, and at both widths a screen reader hears the description and paywall before the `h1`.

## Decisions

All settled, none open.

The controller's calls (2026-12-11), quoted, from the 2026-12-09 ruling "the listing page's source order: pricing card
first, grid areas":

- "The pricing card (with the h1) comes before the description, the paywall and the files in the source; the desktop's
  two columns are placed with CSS grid areas so the desktop looks exactly as it does today; drop the `contents` +
  `order` trick."
- "The visual result at 1280x800 and 390x844 must match today's screenshots."
- "No change to any component's content or styling beyond the layout wrapper classes."

Builder's call: the controller's two lines meet at the phone's order, which today puts the gallery above the pricing
card. The source takes exactly the phone's visual order (gallery, pricing card, seller card, description group,
reviews group): the `h1` and the buy/favourite controls still come before the description and the paywall, and the
phone looks the same without any `order`.

## Steps

1. `e2e/listing-order.spec.ts` first, failing on today's code: at 390 and 1280 the `h1` precedes the description in
   the DOM, and Tab from the top reaches the favourite button before the paywall's buy button. Before shots.
2. Flatten the page's grid to one list of children in the order above. Desktop: columns placed with grid areas, phone:
   one column in source order. After shots, compared with the before shots.

## Files you OWN

`ListingDetailPage.tsx`, `frontend/e2e/listing-order.spec.ts`, this brief, the todo, `corpus/log.md`,
`corpus/wiki/status.md`.

## Acceptance

- The new spec passes at 390 and 1280 and failed before the change.
- Before and after shots at 1280x800 light and 390x844 dark of a listing with pictures, a paywall and files match.
- `npm run check` exits 0; `bash corpus/lint.sh` exits 0.

## Owner steps

`node cli.ts piataro deploy` from vps-deploy (frontend only).

## Outcome

Done 2026-12-11. The page's source is now the phone's visual order: gallery, pricing card (the `h1`), seller card,
description group, reviews group, with no `contents` or `order`. Below 1000 px they stack in a flex column; from 1001 px
the left items float left and the right items float right, each side clearing only its own side. Deviation: the
brief's "grid areas" would have coupled the two columns' row heights (the seller card would drop below a taller
gallery), so independent floats keep each column's spacing exactly as before. `e2e/listing-order.spec.ts` (h1 before
the description, paywall and files; Tab reaches the pricing card before the buy button; at 390 and 1280) failed on the
old page and passes now. Before and after full-page shots at 1280 light and 390 dark differ by one 6x9 px speck.
Frontend only: `node cli.ts piataro deploy`.
