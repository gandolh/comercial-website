# Task 96: The edit page's price section is headed "Preț"

**Depends on:** none.

**Builder:** Sonnet: one text.

**Before you start:** run `brief-board guide`.

Filed 2026-12-27 from this repo's open todos, which the owner had read and asked to be built: stored data stays as it
is, and nothing a person sees changes without an approved drawing. The code was read again before filing. Line numbers
are from that day.

## Context

The edit page of a listing heads its price section "Locație și preț" (location and price), but a listing has no
location. The section holds the price and the switch for a free listing, and nothing else.

The text is `edit.sections.locationPrice` in `frontend/public/locales/ro/common.json:71`, and
`frontend/src/app/modules/listings/pages/EditListingPage.tsx:165` shows it. The owner answered on 2026-12-27: rename
it to "Preț".

## Decisions

All settled. None is open.

- **The heading reads "Preț".** The owner's word, so there is no drawing.
- **Only the text changes.** The key and the names in the code that still say "location" stay: a person doesn't see
  them, and renaming them touches files that this doesn't need.
- **The English file stays as it is.** It has no texts for the edit page at all, and the site is always shown in
  Romanian (`frontend/src/core/lib/i18n.ts:9`).

## Files you OWN

- `frontend/public/locales/ro/common.json` (this one line)
- `frontend/e2e/listing-publish.spec.ts` (one line, where it opens the edit page)

## Files you must NOT touch

- `frontend/src/`, `frontend/public/locales/en/common.json`

## What to do

1. In the browser test that opens the edit page of a free listing, look for the heading "Preț", with its exact name,
   and see it fail.
2. Change the text.

## Acceptance

- The edit page is captured at 1280 x 800 and 390 x 844: the section is headed "Preț", with the ț drawn in the
  heading's own letters, and the headings around it are as before.
- `git grep "Locație"` finds nothing in `frontend`.
- `npm run check` exits 0.
