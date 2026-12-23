# Task 64: The seller's phone route goes

**Depends on:** none.

**Builder:** Sonnet: a deletion.

**Before you start:** run `brief-board guide`.

Filed 2026-12-22 after the owner's answer the same day. The code was read before filing. Line numbers are from that day.

## Context

Buyers reach a seller by message. The older way, a button that showed the seller's phone number, went on 2026-05-27, when
the listing page was rebuilt for digital files. What was left of it goes too.

Left are the route `GET /listings/:id/seller-phone` (`backend/app/src/features/listings/routes.ts:523-549`), its schema
(`backend/app/src/features/listings/schemas.ts:76`) and `fetchSellerPhone`
(`frontend/src/app/modules/listings/services/listings.ts:143-146`). No page calls them.

## Decisions

All settled. None is open.

- **Remove all three.** The owner chose this over bringing the button back: Mercatus sells only files, so there is
  nothing to arrange by phone, and the settings page tells sellers that the number confirms the account.
- **The number stays in the seller's own account**, with its check and the badge.
- **No other reply holds a seller's number.** A test says so for the listing, the public profile and the conversation.

## Files you OWN

- The three files above, `backend/app/src/features/listings/routes.test.ts` and the tests of the two other replies

## Files you must NOT touch

- `backend/app/src/features/auth/`: task 61 repairs the number's check

## What to do

1. Write the test for the three replies.
2. Delete the route, its schema, the import and the client function. Take its row out of the test of hidden listings
   (`routes.test.ts:337`).
3. Search the docs and the generated API files for the route.

## Acceptance

- `grep -rniE "seller-?phone" backend frontend docs` finds nothing outside `node_modules`.
- The old address answers 404 to a signed-in buyer.
- `npm run check` exits 0. Deploy step: `all`, the owner's.

## Outcome (2026-12-23)

- `GET /listings/:id/seller-phone`, `sellerPhoneSchema`, `fetchSellerPhone` and the route's row in the hidden-listings
  test are gone. No page called them, so nothing looks different.
- A test holds that no seller's number is in the listing's reply (signed out and signed in), the public profile (the
  same two) or the conversation (the opening reply, the list, the one conversation and its messages).
- A one-off test, not kept, got 404 from the old address as a signed-in buyer. A kept one would name the route, which
  the first acceptance line rules out.
- `grep -rniE "seller-?phone" backend frontend docs` finds nothing outside `node_modules`, and `npm run check` exits 0.
  Deploy: `piataro all`.
