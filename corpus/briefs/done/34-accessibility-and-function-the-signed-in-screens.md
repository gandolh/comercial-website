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

## Outcome (2026-12-02)

Built in one session on a scratch stack: `seed:dev` into a scratch database, the API on 8091, Vite on 5199, a scratch
password, the live database never touched. Commits `58d5622`..`830d22c`, then this closeout.

**The spec.** `frontend/e2e/a11y.spec.ts` keeps brief 33's public screens and adds every screen in `SCREENS` with the
`signedIn` flag (detail, favorites, messages, orders, order confirmation, dashboard, my listings, settings, create,
edit) plus a paid order's confirmation and an open conversation (`IDS.paidOrder`, `IDS.conversation` in
`frontend/e2e/fixtures.ts`): 12 screens at 1280 and 390, light and dark, 48 axe passes with the same rules (serious and
critical, tags `wcag2a`, `wcag2aa`, `wcag21aa`, no rule excluded). Each first checks that the page stayed signed in.

- First run (the 48 signed-in tests): 46 passed, 2 failed, both `scrollable-region-focusable` on the create wizard's
  stepper at 390, light and dark (it scrolled sideways); the stepper now fits, with the inactive steps' names read but not shown at 390. No contrast pair failed,
  so `frontend/src/contrast.test.ts` is unchanged.
- Last run, after every change: `npx playwright test e2e/a11y.spec.ts --workers=2`: **117 passed (6.2m), exit 0.**

**Keyboard and screen reader**, per screen, at 1280 and 390. Scripted, not by hand (see Deviations): Playwright presses
the keys and reads focus, names and roles from the accessibility tree; no screen reader ran.

- Create wizard: the steps are a list named "Pașii anunțului" with the current step marked; each new step takes focus,
  named "Pasul N din 6: <step>"; an empty title is marked invalid, tied to its error and announced; an empty price and
  the unticked terms are refused the same way. Pass.
- File picker: Tab reaches it, the drop zone shows a 2 px ring while it has focus, it is named by its label; the chosen
  file is announced, its delete button names the file, and focus returns to the picker after a delete. Pass.
- Picture picker: one picker; the chosen picture is named "Poza 1" and announced by file name; its cover and delete
  buttons name the picture. Reordering is drag only: filed.
- Edit page: the same fields and pickers; the renew button's name ends in "Reînnoiește". Pass.
- Conversation: the messages are a log region named "Mesajele cu <name>" (a polite live region), each message starts
  with its sender for a screen reader; a sent message appears in the log at once; the message box and the send button
  are named and focus stays in the box after sending. The conversation list's rows are links, the open one marked
  current, with the unread count in words. Pass.
- Order confirmation and Orders: the download link reads "Descarcă „<title>”"; each order's title is its heading and
  link. Pass.
- Dashboard: a stat card reads label then value ("Anunțuri active 8 anunțuri"); headings run h1 then h2; a simulated
  payout is announced. My listings: every row action names its listing. Pass.
- Dialogs and menus: the delete confirmation takes focus, keeps Tab inside, and Esc returns focus to the delete
  button; the contact dialog opens in its named message box and Esc returns focus to the contact button; the user
  menu (1280) takes focus and Esc returns it to "Profil". Pass.
- Review form: the stars are a radio group named "Notă", arrow keys move to 5, a missing rating is announced. Pass.
- Settings: no label without a control; the profile save is announced. Pass.

**Function walk**, each flow at 1280 and 390, last run on a fresh copy of the seed after the last code change:

1. Sell: pass at both widths (demo at 1280 light, cristina at 390 dark): every wizard step with one image and one file,
   the preview, publish (with its toast), in My listings and on its category page, edit saves the title, delete (after
   the dialog) leaves a 404. Renew: "Casă tradițională, model 3D gratuit" (1280) and "Calendar de conținut pentru
   rețele sociale" (390) go to 30 days, with a toast. The publish rule: the API answers 422 "cel puțin un fișier
   descărcabil este necesar pentru publicare"; a resumed empty draft opens on the files step with Continue disabled;
   a publish refused after its file was removed says why and returns to the files step.
2. Buy: pass. 1280: "Efecte sonore pentru jocuri — 150 de sunete" (69 RON) to the confirmation, the file
   `audio-13.zip` a valid ZIP, the order in Orders under its title; the free "Carte de rețete de post și de sărbători"
   downloads `ebook-21.zip`, valid, with no order (orders 6 to 7). 390: "Curs video: bazele fotografiei de produs" (129
   RON), `ebook-20.zip`, and the free `diverse-37.zip` (7 to 8). Under the `/piataro/` base (Vite with
   `PIATARO_BASE`), the fake payment returns to `/piataro/comenzi/confirmare`.
3. Talk: pass at 390; at 1280 one check failed in the script, not the app. Contacting Jane (1280) and Radu (390)
   opens the conversation with the message in it; a reply from Elena is counted unread by the API, and opening it
   clears the count, the list's mark included, with no reload. At 390 the list read "1 mesaj necitit". At 1280 the
   check expected that singular, but the seed's unread message and the walk's made two; the check was widened and not
   re-run there. A separate probe at 1280 that posted two replies read the row as "2 mesaje necitite".
4. Review: pass. On a bought listing with another buyer's review, the form shows (not that review as yours); the
   average goes from 3 (1) to 4.0 (2); a second review from the same buyer replaces the first; a rating of 6 is
   refused (422).
5. Earn: pass. Elena: 69,00 RON − 1,73 RON = 67,27 RON (2.5 percent), a simulated payout of 211,56 RON, balance 0.
   Radu: 129,00 − 3,23 = 125,77 RON, payout 285,66 RON.
6. Keep: pass. From a card (fonturi at 1280, video at 390) and from a detail page, add and remove; Favorites lists 11,
   then 13, then follows each removal.
7. Settings: pass (jane at 1280, cristina at 390): the badges show, the support button goes to Contact, the profile
   saves and survives a reload, the password changes and changes back, and Ward (its status stubbed on) shows the
   link form. The round trip with a real Ward was not walked. One run at 390 measured a horizontal scroll at its end;
   four reruns and a direct probe measured none (page 390 px wide), and `overflow-390` passes on settings.
8. Session: pass. Sign out (the user menu at 1280, the dashboard's new "Deconectare" at 390) lands on Home with the
   token gone; all 10 signed-in paths, visited unsigned, land on `/autentificare?next=<path>`; signing in returns to
   `/comenzi/confirmare?order_id=…`, query included; a stale token lands on sign in with the way back and returns.
   Under `/piataro/`, at both widths: an unsigned `/piataro/cont` lands on `/piataro/autentificare?next=%2Fcont` and
   signing in returns to `/piataro/cont`; a stale token on `/piataro/cont/anunturi` lands on the base's sign in with
   the way back. Sign out, the ten paths and a return with a query ran at the root only. The return after a Ward
   sign-in was not walked (no real Ward here).

**Faults the walks found, fixed.** Favorites listed nothing (it read a page object from an endpoint that returns a bare
array); Orders showed "Anunț <id>" (the API now names the listing on every order, `listing_title`, with a route test;
no schema change); saving an edit, pausing or activating said it failed though the API saved it (the write calls read
the API's record reply as a listing and threw); contacting a seller closed the dialog without opening the conversation
(the reply is the conversation, not `{ conversation, message }`); another buyer's review showed as "Recenzia ta"; the
renew button's name had no action; opening a conversation left the unread mark in the list and the bar; the wizard
jumped back a step after an upload or a window refocus; an empty price passed; a refused publish gave no reason;
Settings' support button did nothing; the dashboard had no way to the orders and, at 390, no sign out; signed-in pages
redirected to sign in without the way back, and the 401 handler and the buy button's return address dropped the base
path.

**Other checks.**

- `overflow-390.spec.ts`, the whole file: **48 passed, exit 0.** The dashboard's recent conversations no longer
  overflow (a `grid-cols-1` column and a time that does not shrink in
  `frontend/src/app/modules/dashboard/components/RecentConversations.tsx`).
- `screens.spec.ts` (one red fill, Cinzel on titles only), `shell`, `focus-ring`, `password`: 135 passed, exit 0.
  `overlays` (with `SHOTS_DIR`), `reduced-motion`, `too-many-tries`, `ward-link`, `theme`: 40 passed, exit 0.
- `npx vitest run app/src/features/orders/routes.test.ts`: 5 passed.
- `npm run check`: exit 0 (typecheck, lint, format, conventions, 200 backend and 150 frontend tests), read from the
  cached log. `vite build` with `PIATARO_BASE=/piataro/`: exit 0.

**Shots** (1280x800 light, 390x844 dark), [`corpus/verify/2026-12-02-signed-in-a11y/`](../../verify/2026-12-02-signed-in-a11y/),
`before-*` from the code before this brief and `after-*`. The wizard's first step looks the same. The dashboard gains
"Comenzile mele" and "Deconectare" in its quick actions, says "Rezumatul contului tău.", and its recent conversations
stay inside the column (before, they ran past the page's right edge at 1280 too). The unread count reads 0 before and
1 after only because the before set was taken after the first spec run had opened that conversation.

**Unslop.** 25 words rows applied and marked "Promoted to brief 34." The look rows (the icon tiles, the round badges,
the tinted box) stay in the todo as owner calls.

**Todos filed.** `deleting-a-listing-deletes-its-orders.md` (the orders table cascades on a listing's delete),
`drafts-count-toward-the-weekly-limit.md` (abandoned drafts use the week's listings, and the fifth can't be
published), `pictures-reorder-only-by-dragging.md`, `the-edit-page-cannot-change-the-files.md`,
`the-user-menu-has-no-orders.md`, `a-stale-token-sends-any-page-to-sign-in.md` (found reading the 401 handler, not
walked); `numbers-in-list-addresses-are-quoted.md` gains the parse side (an all-digit search
value reads back as a number).

**Deviations.**

- The keyboard and screen-reader checks are scripted (Playwright keys and the accessibility tree), not done by hand
  with a screen reader.
- `frontend/src/app/routes/RequireSignIn.tsx` (new, outside the files owned): one guard for every signed-in route,
  applied in each module's `routes/index.tsx` (`signedInOnly`) and in `EditListingPage.tsx`, instead of each page's own
  redirect, which lost the way back. Flow 8 needs it.
- `frontend/src/core/lib/axios.ts:19` (outside the files owned): the 401 handler sends to sign in with `next` and
  keeps the base path.
- `frontend/src/app/modules/listings/services/listings.ts:98` (outside the files owned): the edit, renew, pause and
  activate calls return nothing instead of misreading the reply.
- `frontend/src/app/modules/listings/components/ImageUploader.tsx:96`, `ImageThumbnail.tsx:39`, `RenewButton.tsx:106`
  (outside the files owned, used by the wizard and the edit page): the pictures' names and announcements, the renew
  action in the button's name.
- `frontend/src/app/modules/reviews/components/ReviewsSection.tsx:203` (outside the files owned): "your review" is the
  one whose buyer is you.
- `frontend/e2e/fixtures.ts:7` (two ids; the fixture's sign-in throws when it fails) and
  `frontend/e2e/password.spec.ts:43` (the success text moved with its unslop row).
- `frontend/src/app/modules/dashboard/pages/DashboardPage.tsx:168` and `:179`: two quick actions added, "Comenzile
  mele" and "Deconectare". The Orders page had no way in but a payment's confirmation, and at 390 there was no sign
  out at all (the user menu shows from 768 px). The owner may prefer them elsewhere
  (`todos/the-user-menu-has-no-orders.md`).
- Steps 2 and 3 share one commit (`311f264`): the accessibility fixes and the walk's fixes touch the same files.
