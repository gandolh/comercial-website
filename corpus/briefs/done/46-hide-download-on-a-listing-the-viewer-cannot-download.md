# Task 46: Hide Download on a listing the viewer cannot download

**Depends on:** none.
**Builder:** Sonnet: one boolean on the listing detail response, one prop on the pricing card, one e2e test.
**Before you start:** run `brief-board guide` ([corpus/CLAUDE.md](../../CLAUDE.md)).

Filed 2026-12-11 from the todo [an unbought listing offers download](../../todos/an-unbought-listing-offers-download.md).
After this brief the pricing card shows "Descarcă asset" exactly when the server would serve the file.

## Context

Checked against the code on 2026-12-11.

- [`PricingCard.tsx`](../../../frontend/src/app/modules/listings/components/PricingCard.tsx) showed the Download button
  to every non-owner on a digital listing, bought or not (seen on mock listing `2000…0005` with the demo account). The
  server refuses with 403.
- The server's rule is `canDownloadListing` in `features/assets/routes.ts`: a live free listing, a live listing of the
  viewer's own, a paid order for the listing, or a paid order for a bundle that contains it.
- The page knew only the paid order for the listing itself (its orders query), so it could not tell the bundle case.

## Decisions

All settled, none open.

The controller's calls (2026-12-11), quoted:

- "The page shows the Download button exactly when the server would allow the download, and hides it otherwise. Hide,
  don't convert: the paywall's existing buy action stays the one way to buy, no second buy button."
- "If nothing tells the page, add one boolean to the listing detail response, computed by the same check the download
  route uses (one shared function, not a copy), with a backend test."

Builder's calls: the shared function moves to `features/orders/service.ts` (next to `hasPaidOrder`); the download routes
call it too. The page's `canDownload` is the server's `can_download` or a paid order it saw this session (so a
purchase made on the page shows the button without a reload). An anonymous viewer gets `false` for a paid listing and
`true` for a free one.

## Steps

1. `can_download` on `GET /listings/:id`, from the shared function; backend test in `features/assets/routes.test.ts`.
2. `PricingCard` takes `canDownload` and renders the Download button only when true; the page passes it.
3. `e2e/listing-download.spec.ts`: an unbought paid listing shows no Download button. Before and after shots.

## Files you OWN

`features/orders/service.ts`, `features/orders/index.ts`, `features/assets/routes.ts`, `features/assets/routes.test.ts`,
`features/listings/{routes,helpers,schemas}.ts`, `PricingCard.tsx`, `ListingDetailPage.tsx`, the listing service and
type, `frontend/e2e/listing-download.spec.ts`, this brief, the todo, `corpus/log.md`, `corpus/wiki/status.md`.

## Acceptance

- The backend test and the e2e test failed on the old code and pass now.
- Shots at 1280 light and 390 dark of the unbought listing show no Download button; a bought listing shows it.
- `npm run check` exits 0; `bash corpus/lint.sh` exits 0.

## Owner steps

`node cli.ts piataro all` from vps-deploy (the API changed).

## Outcome

Done 2026-12-11. `GET /listings/:id` carries `can_download`, from `canDownloadListing` in `features/orders/service.ts`,
which the two download routes now call too (it also covers a bundle's child, which the page's orders query could not).
`PricingCard` renders the Download button only when it is true; the page passes it (or a paid order seen this session).
`features/assets/routes.test.ts` (can_download for anonymous, unbought, seller, buyer) and the new case in
`e2e/listing-download.spec.ts` failed on the old code and pass now. Shots at 1280 light and 390 dark of mock listing
`2000…0005` show the price, "Contactează autorul" and no Download; the bought listing shows "Descarcă asset". No
component test: the frontend's vitest runs in node without a DOM, so the e2e case covers the card. API changed:
`node cli.ts piataro all`.
