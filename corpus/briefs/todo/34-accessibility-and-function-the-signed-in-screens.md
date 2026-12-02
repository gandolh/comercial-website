# Task 34: Accessibility and function: the signed-in screens, and every action end to end

**Depends on:** 32 (the seed data), 33 (the axe spec and the shell fixes), 35 (the invoice screens are gone first).
**Builder:** Opus: it audits, decides what is a bug, and fixes across components.
**Before you start:** run `brief-board guide` ([corpus/CLAUDE.md](../../CLAUDE.md)).

Filed 2026-12-02. After this brief, the screens behind the sign-in pass the same accessibility check as the public
ones, and each thing the owner can do there (sell, buy, download, message, review, get paid) is walked end to end and
works.

## Context

The owner wrote on 2026-12-02: "Make sure everything is accesible and functional, you can create mock-up records."

Brief 33 covers the public screens and adds `frontend/e2e/a11y.spec.ts`. This brief covers the rest of `SCREENS`
in [`frontend/e2e/fixtures.ts`](../../../frontend/e2e/fixtures.ts), read at run time: favorites, messages, orders, the
order confirmation, the dashboard, my listings, settings, create listing, and edit listing. Only the owner signs in on
the live demo (decisions.md), through the app's own login or Ward; the e2e fixtures sign in as the dev account
(`demo@example.com`) on a scratch database.

If the invoice screen (`/facturi`) is still in `SCREENS` when this brief starts, audit it too. If a brief that removes
it has run, there is nothing to do for it.

## Decisions

All settled. None of them is open.

- **Extend brief 33's spec, do not start another.** `a11y.spec.ts` gains the signed-in screens (they use the fixture's
  `signedIn` flag), same rules (axe serious and critical, tags `wcag2a`, `wcag2aa`, `wcag21aa`), same four
  combinations (1280 and 390, light and dark).
- **Keyboard and screen-reader behaviour by hand**, with a result line per screen in the outcome note: the create
  wizard's steps are reachable and announce their step and errors; the file and image pickers work from the keyboard
  and name the chosen file; the conversation view's message list is a log region and a new message is announced; the
  order confirmation's download buttons have names that include the listing; the dashboard's stat cards read as
  label then value; dialogs and menus (user menu, delete confirmation) trap focus and return it.
- **Function walk, on a scratch database seeded by `seed:dev` (brief 32), one pass each, at 390 and 1280:**
  1. Sell: create a listing through every wizard step with one image and one file, see the preview, publish, find it
     in My listings and on its category page, edit it, renew an expiring one, delete one. The publish rule (at least
     one asset) refuses an empty listing with a clear message.
  2. Buy: open another seller's paid listing, buy it with the fake payment, reach the confirmation, download the file
     (a valid ZIP), see the order in Orders; a free listing downloads without an order.
  3. Talk: message a seller from a listing, see the conversation in Messages with the unread mark clearing.
  4. Review: leave a review on a bought listing (one per listing per buyer, 1 to 5 stars) and see the average update.
  5. Earn: the dashboard's earnings section and payout ledger show the 2.5 percent fee on a sale.
  6. Keep: favorite and unfavorite from a card and from the detail page; the Favorites screen follows.
  7. Settings: profile fields save; the password form works (brief 16's wiring); the email and phone badges show;
     Ward linking shows its state (the round trip needs a real Ward and is not walked here).
  8. Sign out and back in; an unsigned visit to a signed-in path lands on sign in and returns to the path after.
- **Every failure is fixed or filed.** A bug in the walk is fixed if it takes a label, handler, query or one-file change
  (with a test where the area has tests); a larger one becomes a todo in `corpus/todos/` with the steps to reproduce, and
  the outcome note lists it. The brief does not rebuild a flow.
- **Backend changes are allowed only for a bug the walk finds**, with a route test; no schema change and no migration.
- **Unslop rows.** Words rows in `corpus/todos/unslop-the-ui.md` whose file the brief edits are applied and marked
  "Promoted to brief 34."; the dashboard's and settings' look rows (the icon tile, the round badge, the tinted box) are
  Owner calls on the wiki page and stay in the todo.
- **The live database is never touched.** The walk runs on a scratch database; any account or listing the walk creates
  stays in it.

## Files you OWN

- `frontend/e2e/a11y.spec.ts` (extend), `frontend/src/contrast.test.ts`
- `frontend/src/app/modules/{create-listing,dashboard,favorites,messaging,orders,settings,invoices}` and
  `frontend/src/app/modules/listings/pages/EditListingPage.tsx` (a11y and bug fixes only); `invoices` only if the
  screen still exists
- `backend/app/src/features/*` only for a bug the walk finds, with its test
- `frontend/public/locales/*/common.json` (strings the fixes add or the promoted rows change)
- `corpus/todos/` (new todos for what is too large), `corpus/todos/unslop-the-ui.md` (rows promoted),
  `corpus/wiki/status.md`, `corpus/log.md`

## Files you must NOT touch

- The public screens' modules (brief 33), the shell, the migrations, the seed (brief 32), the Roman tokens beyond a
  failing pair, the live data.

## Steps

1. Extend the spec to the signed-in screens; run it on the scratch stack; list the violations.
2. Fix them (names and labels, error wiring, focus management in the wizard and the dialogs, contrast).
3. Walk the eight flows above at 390 and 1280; write one result line per step; fix or file each failure.
4. Re-run the spec and the focus-ring, overflow and red-fill specs that touch these screens.
5. Before and after shots of the create wizard's first step and the dashboard (1280x800 light, 390x844 dark).
6. Apply and mark the promoted rows; update the status line and the log.

## Acceptance

- [ ] The extended `a11y.spec.ts` passes on every screen in `SCREENS` at both widths and both themes.
- [ ] `npm run check` exits 0 (read the cached log); backend tests pass if any backend file changed.
- [ ] The outcome note has the result of each of the eight flows, and lists every todo it filed.
- [ ] A downloaded file from a seeded purchase opens as a valid ZIP; an order, a review and a ledger line appear.
- [ ] `bash corpus/lint.sh` passes. End move `ready_for_deploy`.

## Owner steps

- `node cli.ts piataro deploy` from vps-deploy for a web-only result. If a backend file changed, run
  `node cli.ts piataro server` first and then the deploy. Do the database rename of status.md, step 8, before either
  if it is still pending.

## Owner decisions

- Asked 2026-12-02 (owner): "Make sure everything is accesible and functional, you can create mock-up records."
- Controller's call (owner may overrule): a failure too large for a label or one file is filed as a todo instead of
  rebuilt, so this brief stays one sitting.
- Mine (technical): the eight flows, the single extended spec.
