# Task 63: The inbox says when it could not load

**Depends on:** none.

**Builder:** Sonnet: error states in four views, with a component the app already has.

**Before you start:** run `brief-board guide`.

Filed 2026-12-22 by an improvements sweep over the estate's repos. The code was read again before filing. Line numbers
are from that day.

## Context

When messages or a seller's page can't be loaded, Mercatus says so and offers to try again, as its search already does.

Four views read only the loading state of their query, so a failed load looks like an answer:

- **The inbox** (`frontend/src/app/modules/messaging/pages/ConversationsPage.tsx:13,30-48`) says there are no
  conversations.
- **The dashboard's box** (`frontend/src/app/modules/dashboard/components/RecentConversations.tsx:12-26`) says the same.
- **One conversation** (`frontend/src/app/modules/messaging/pages/ConversationPage.tsx:23-24,56-63`) shows a spinner for
  ever. The same happens with the address of a conversation that doesn't exist or isn't yours.
- **A seller's page** (`frontend/src/app/modules/public-profile/pages/PublicProfilePage.tsx:23-25,44-51`) says the
  seller wasn't found.

Four actions fail without a word:

- a message that isn't sent, and a payout that isn't made (`EarningsSection.tsx`)
- earnings that don't load, on the same card
- a review that isn't deleted (`ReviewsSection.tsx:207`, a `catch` with nothing in it)

Search, categories and favorites use `ErrorCard` (`frontend/src/core/components/ui/ErrorCard.tsx`) for this. Read in the
code, not run.

## Decisions

All settled. None is open.

- **`ErrorCard` with its "Încearcă din nou" button** in all four, only when there is no data to show. A list that is
  already on screen stays when the refresh every 30 seconds fails.
- **"Not found" shows only for a 404**, on the seller's page.
- **A conversation that isn't in the loaded list** shows "Conversația nu a fost găsită" with a link to the inbox.
- **A failed action shows a short error message** in the corner, the way the app's other actions do. A message that
  wasn't sent stays in the writing field, as it does today.
- **A failed `markAsRead` stays silent.** It runs again with the next message. It gets a `catch`, so it no longer leaves
  an unhandled rejection.

## Files you OWN

- The four files above, `EarningsSection.tsx`, `ReviewsSection.tsx`, their tests, the translation files

## Files you must NOT touch

- `backend/`, `ErrorCard.tsx`

## What to do

1. Test each view with a failed first load. Test the inbox with a failed second one too, and the conversation with an
   unknown id.
2. Test each of the four actions with a server that answers 500.
3. Add the states and the messages.

## Acceptance

- No view says "none" or "not found" after a server error, and the button loads it.
- Each failed action says so, and the text of a message that wasn't sent is still in the field.
- `npm run check` exits 0. Deploy step: the frontend, the owner's.

## Outcome (2026-12-22)

- `ErrorCard` with its button on the inbox, the dashboard's box, a conversation and a seller's page, only when there
  is nothing to show. The seller's page says "not found" for a 404 only, and its listings have their own card, so a
  failed load no longer reads as a seller with none.
- A conversation that is not in the loaded list shows "Conversația nu a fost găsită" and a link to the inbox.
- A message not sent, a payout not made and a review not deleted each show a message; the text stays in the field.
  Earnings that do not load show the card with its button.
- `markAsRead` fails silently.
- `e2e/load-errors.spec.ts` covers each with a 500.
- Not covered: a review list that fails to load still reads as having no reviews.
- Deploy, the owner's: from vps-deploy, `node cli.ts piataro deploy`.
