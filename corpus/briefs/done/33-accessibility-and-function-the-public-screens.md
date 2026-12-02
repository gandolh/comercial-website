# Task 33: Accessibility and function: the public screens

**Depends on:** 32 (the seed data), 35 (the invoice screens are gone first).
**Builder:** Opus: it audits, decides what is a bug, and fixes across components.
**Before you start:** run `brief-board guide` ([corpus/CLAUDE.md](../../CLAUDE.md)).

Filed 2026-12-02. After this brief, the screens a visitor can open without signing in pass an automated accessibility
check, work by keyboard, and every control on them does something or is gone.

## Context

The owner wrote on 2026-12-02: "Make sure everything is accesible and functional, you can create mock-up records."

The screens come from `SCREENS` in [`frontend/e2e/fixtures.ts`](../../../frontend/e2e/fixtures.ts), read at run time so
this brief does not depend on which screens other briefs remove: home, categories, a category, search, a listing's
detail, a seller's public profile, sign in, the Ward return, email verification, terms, privacy, cookies, about, contact
and help. Each at 1280 and 390, light and dark.

No axe is installed; the repo checks focus rings, reduced motion, overflow at 390 and contrast tokens with Playwright
and two vitest files (`frontend/e2e/focus-ring.spec.ts`, `overflow-390.spec.ts`,
`frontend/src/contrast.test.ts`). Controls that look dead, confirmed by reading the code on 2026-12-02 (no handler):

- Home's "how it works" button (`ctaHowItWorks` in `HomePage.tsx`, the second button in the closing band).
- The footer's share and email buttons (`core/components/layout/Footer.tsx`, "Distribuie" and "Email").
- The navbar's notifications button (`core/components/layout/Navbar.tsx`, "Notificări"), visible when signed in; this
  brief owns the shell, so it covers it for both parts.

## Decisions

All settled. None of them is open.

- **One tool, one spec.** Add `@axe-core/playwright` as an exact-pinned dev dependency of `frontend/` (the repo pins
  every version, `.npmrc` sets `save-exact`), and one spec, `frontend/e2e/a11y.spec.ts`, that opens each public screen
  at 1280 and 390 in light and dark and fails on any axe violation of impact serious or critical with the tags
  `wcag2a`, `wcag2aa`, `wcag21aa`. No crawl: only the listed screens, one pass each. A violation the builder judges a
  false positive is excluded by rule id in the spec with a one-line reason; none is excluded to save time.
- **A keyboard walk by hand, once per screen group**, with a written result in the outcome note: Tab reaches every
  control in reading order, a visible focus ring everywhere, no keyboard trap, Esc closes the cookie banner's and the
  autocomplete's popups, the skip link (add one if the shell lacks it) lands on `main`.
- **Dead controls get one of two fixes.** If the action is part of selling or browsing, wire it: "how it works" opens
  the help page's relevant section (`/ajutor`), the footer's Distribuie copies the page address (or opens the platform
  share sheet where `navigator.share` exists) with a polite confirmation, the footer's Email is a `mailto:` link to the
  contact page's address. If there is nothing behind it, remove the button. Notifications has no backend feature
  (there is no notification list), so it is removed. Controller's call (owner may overrule): remove rather than build a
  notification centre.
- **Forms.** Every input has a visible label or an `aria-label`; an error message is tied to its field with
  `aria-describedby` and announced (`role="alert"` or a live region); the sign-in and search forms are checked.
- **Images and icons.** A listing's pictures have meaningful `alt` text from the title; decorative icons are
  `aria-hidden`; icon-only buttons have names.
- **Contrast.** Failures axe finds are fixed by changing the token or class, not by lowering the rule, and
  `src/contrast.test.ts` gains a pair for any new combination. Mercatus keeps its Roman palette: only the failing pair
  moves, by the smallest step.
- **Bounded fixes.** A label, an `alt`, a role, a class or a handler goes in. A screen that needs a new layout to pass
  (rare) is reported in the outcome note and filed as a todo in `corpus/todos/`, not rebuilt here.
- **Unslop rows on these screens.** The words rows in `corpus/todos/unslop-the-ui.md` whose file is one this brief
  edits are applied with the fix and marked "Promoted to brief 33."; rows on files it does not touch stay.
- **Function walk.** On the seeded scratch database: search with and without diacritics, a filter, the sort, open a
  listing, see its reviews, open the seller's profile, switch the theme, accept and refuse the cookie banner,
  change page in a list. Each action is confirmed working in the browser at 390 and 1280; a failure is fixed or filed.
- **The live database is never touched**; the walk runs on a scratch database made by `seed:dev` (brief 32).

## Files you OWN

- `frontend/e2e/a11y.spec.ts` (new), `frontend/package.json` and its lockfile (the one dev dependency),
  `frontend/src/contrast.test.ts`
- The components of the public screens: `frontend/src/app/modules/{home,categories,search,listings,public-profile,legal,auth}`
  and `frontend/src/core/components/{layout,ui,brand}` (a11y and handler fixes only)
- `frontend/public/locales/*/common.json` (only for strings the fixes add or the promoted rows change)
- `corpus/todos/unslop-the-ui.md` (the rows promoted), `corpus/wiki/status.md`, `corpus/log.md`

## Files you must NOT touch

- The signed-in screens' modules (brief 34): create-listing, dashboard, favorites, messaging, orders, settings and the
  invoices module.
- The backend, the migrations, the Roman identity's tokens other than a failing pair, the live data.

## Steps

1. Add the dependency and the spec; run it on a scratch stack seeded by `seed:dev`; list every violation.
2. Fix them group by group (contrast, names and labels, structure, focus), re-running the spec.
3. Do the keyboard walk and the function walk; fix or file what fails; handle the three dead controls.
4. Add the focus-order and name checks to the spec for the footer buttons and the skip link.
5. Before and after shots (1280x800 light, 390x844 dark) of Home and a listing's detail only.
6. Apply and mark the promoted rows; update the status line and the log.

## Acceptance

- [ ] `frontend/e2e/a11y.spec.ts` passes on every public screen at both widths and both themes (the run's output in
      the outcome note).
- [ ] `npm run check` exits 0 (read the cached log).
- [ ] The three dead controls are wired or removed; no button on a public screen is without an action or a name.
- [ ] The keyboard walk and the function walk each have a result line per screen in the outcome note.
- [ ] No horizontal scroll at 390 (`overflow-390.spec.ts` still passes) and the red-fill and Cinzel specs still pass.
- [ ] `bash corpus/lint.sh` passes. End move `ready_for_deploy`.

## Owner steps

- `node cli.ts piataro deploy` from vps-deploy (the web build; no backend change). If the owner has not yet renamed the
  live database file (status.md, step 8), do that first; this brief does not change it.

## Owner decisions

- Asked 2026-12-02 (owner): "Make sure everything is accesible and functional, you can create mock-up records."
- Controller's call (owner may overrule): remove the notifications button instead of building notifications; wire the
  footer's share and email buttons; add axe as a dev dependency.
- Mine (technical): the rule sets, the single spec, the bounded-fix line.

## Outcome (2026-12-02)

Built in two sessions. The first builder's session ended before it committed; a second builder read its work tree
against this brief, re-ran every check below on a fresh scratch stack (`seed:dev` into a scratch database, the API on
8091, Vite on 5199, a scratch password) and committed it as `39ab248`..`abf3b16`.

**The spec.** `@axe-core/playwright` 4.14.1, an exact-pinned dev dependency of `frontend/`, and
`frontend/e2e/a11y.spec.ts`. It reads `SCREENS` at run time and keeps every screen that needs no sign-in, plus the
listing's detail opened signed out: 15 screens at 1280 and 390, light and dark, 60 axe passes that fail on any serious
or critical violation tagged `wcag2a`, `wcag2aa` or `wcag21aa`. No rule is excluded. Nine more tests: the cookie banner
in both themes; Esc closes the banner without storing a choice; at both widths the first Tab stop is the skip link,
outlined, and Enter lands on `main`; the footer's order (theme, share, email), names and actions; the sign-in form ties
its error to the field; a wrong password is announced and the page stays; signed in, the bar has no notifications
button.

- First run (the axe tests only, 62): 50 passed, 12 failed, all `link-in-text-block` (serious) on Termeni,
  Confidențialitate and Cookies at the four combinations: links inside a sentence marked by colour only. They are
  underlined now; no token moved, so `contrast.test.ts` needs no new pair (the skip link uses `on-surface` on
  `surface-container-lowest` and an `on-nav-band-variant` outline over the bar, both pairs it already checks).
- Last run, after every change: `npx playwright test e2e/a11y.spec.ts --workers=1`: **69 passed (5.6m), exit 0.**
- Once, outside the spec: axe on the detail page signed in (two listings, both widths, both themes) finds no serious or
  critical violation. The spec runs the detail signed out; brief 34 adds the signed-in screens.

**Fixes, by group.**

- Contrast: the in-text links above.
- Names and labels: decorative icons `aria-hidden` (error card, autocomplete, pagination, contact cards, help, email
  verification, the detail's back link); `Input` ties its error or hint to the field (`aria-describedby`,
  `aria-invalid`) and announces the error (`role="alert"`), as do the sign-in page's error boxes; pagination is a `nav`
  named "Paginare" with "Pagina N" buttons and `aria-current`; a review's stars read as one image, "N din 5 stele"; the
  seller's avatar is decorative, the name beside it.
- Structure: category and search hold their results band inside `main` (it sat outside); the seller's profile is a
  `main` (it had none).
- Focus: a skip link, "Sari la conținut", the first Tab stop, shown over the bar while focused, focuses `main`; Esc
  closes the cookie banner while focus is in it.

**Dead controls.** Home's "Cum funcționează?" links to `/ajutor#anunturi`, and the help page scrolls to and focuses the
group in the address. The footer's share button and the gallery's (dead too) share the page through one `ShareButton`:
the system sheet where `navigator.share` exists, else the address is copied with a toast. The footer's email button is
a `mailto:` to the support address the contact page lists. "Raportează anunțul" on the detail (dead too) opens an email
to support with the listing's title and address. Notifications is removed. A sweep of the owned modules and the shell
finds no other `<button>` or `<Button>` without a handler, a submit type or a menu role, and no `href="#"`.

**Faults the walks found, fixed.** Home's search left for the results on the first typed key (Base UI's
`onValueChange` ran the select handler on every change); a seller's profile listed nothing (it read `{ items }` from an
endpoint that returns an array of cards); a wrong password reloaded the sign-in page (the 401 handler sent every 401
to `/autentificare`); Help's "Cum primesc factura?" promised an emailed invoice, and now says Mercatus issues none.

**Keyboard walk**, at 1280 and 390, signed out. Scripted, not by hand: Playwright presses Tab through every stop and
reads each stop's ring (an outline or a box shadow in the computed style), region and position, and a second script
walks the cookie banner, Esc and the skip link (see Deviations):

- Home: 52 stops; skip link, bar, main, footer (and the bottom bar at 390); a ring on every stop; no trap.
- Categories: 29 stops (30 at 390); same order, rings, no trap.
- Category and search: 34 stops each; the band is inside `main` now; rings, no trap. On the category page the skip link
  lands on `main` and the next Tab is the view switch (1280) or "Filtre" (390); search was not walked for it.
- Listing detail: 36 stops (37); rings, no trap; the skip link lands on `main`. One upward jump at both widths: Tab
  goes from the gallery to the paywall's buy button, then back up to the favourite button and the pricing card. Filed
  (`todos/the-listing-page-reads-out-of-order.md`), not fixed: it needs a new source order.
- Seller profile: 34 stops (35); before, 15 at 1280 with nothing between the bar and the footer. Rings, no trap.
- Sign in, Ward return, email verification: 4, 4 and 2 stops on the auth card (no shell, so no skip link); rings; the
  errors are alerts tied to their fields.
- Terms, privacy, cookies, about, contact, help: 18, 20, 17, 17, 20 and 31 stops (one more each at 390); rings, no
  trap; the skip link on terms lands on `main`.
- The cookie banner, with no stored choice: Tab reaches it last (stop 53 on Home, after the footer: it is last in the
  page); Esc closes it at both widths and stores nothing. Focus then falls to the page body, as it does after its
  buttons. Filed (`todos/the-cookie-banner-drops-focus.md`), not fixed: it touches the shell's order.
- The autocomplete: suggestions open on typing; Esc closes them.

**Function walk**, on the scratch database, each step at 1280 and at 390, all passing:

- Home: "Șablon" and "Sablon" each find 5 listings; typing stays on Home; ArrowDown and Enter on a suggestion open the
  results for that title; "Cum funcționează?" lands on Help's "Postarea anunțurilor".
- Category (Grafică): the ZIP filter leaves 4 cards (through the Filtre sheet at 390).
- Search results: the price sort puts 12 prices in order; the next page loads other cards and marks Pagina 2 current.
  The address reads `?pagina=%222%22`: filed (`todos/numbers-in-list-addresses-are-quoted.md`).
- Listing detail: opens from a list, shows its review with the stars named; the gallery's share copies the address;
  the report link is a `mailto:` to support.
- Seller profile: "9 anunțuri active" and 9 cards.
- Shell: the theme goes dark and back; the cookie banner's Accept and Refuse each store the choice and stay closed on
  reload; the footer's share copies the address with a toast; its email is a `mailto:` to support.
- Terms, privacy, cookies, about, contact, help: every link in `main` opens (2, 4, 1, 1, 4, 1); Help's invoice answer
  opens and closes.
- Auth: the Ward return without a token lands on sign in with an announced error; email verification without a token
  shows "Link invalid" and a way home; an empty sign-in ties "Email invalid" to the field; a wrong password against the
  real API says "Email sau parolă incorectă. Încearcă din nou." and stays.

**Other checks.**

- `overflow-390.spec.ts`: 46 passed, 2 failed (exit 1). All 30 public-screen tests pass. The two failures are the
  dashboard, light and dark, at 452 px: the three rows of `dashboard/components/RecentConversations.tsx` (the seed's
  conversations) overflow `main`. The same test against HEAD's frontend before this brief (`e86782e`, exported with
  `git archive` and served on the same port and data) fails too, at 460 px, with the same three rows. It comes before
  this brief and sits in brief 34's module; left alone.
- `screens.spec.ts` (one red fill, Cinzel on titles only), `identity.spec.ts` and `category.spec.ts`: 106 passed, exit
  0. `shell`, `overlays` (with `SHOTS_DIR` set, so it runs), `focus-ring`, `home` and `filters`: 52 passed, exit 0.
  `legal-citations`, `theme`, `rename`, `reduced-motion`, `ward-link`, `password` and `too-many-tries`: 40 passed, 2
  skipped (ward-link's shots, which need `SHOTS_DIR`), exit 0. Every spec in `frontend/e2e/` ran after the last code
  change except `shots.spec.ts` (README captures).
- `npm run check`: exit 0 (typecheck, lint, format, conventions, 199 backend and 150 frontend tests), read from the
  cached log.

**Shots** (1280x800 light, 390x844 dark; Home signed out, the detail signed in, as the before set was taken):
[`corpus/verify/2026-12-02-public-a11y/`](../../verify/2026-12-02-public-a11y/), `before-*` from HEAD and `after-*`.
Besides the detail's view counter (the walks opened that listing), they differ in the words only: sentence case,
and no notifications bell in the bar.

**Unslop.** 30 words rows promoted, each marked "Promoted to brief 33.": the rows whose text a public screen shows,
in a file this brief edits. The rows for the signed-in screens' strings in `common.json` and the look rows stay.

**Todos filed.** `the-listing-page-reads-out-of-order.md`, `the-cookie-banner-drops-focus.md`, `the-help-page-promises-what-the-demo-lacks.md` (five answers
describe sign-up, a reset email, card payments, a purchase history and refunds; the new invoice answer points to
"Comenzile mele", which only an order's confirmation links to), `numbers-in-list-addresses-are-quoted.md`.

**Deviations.**

- `frontend/src/core/lib/axios.ts:17` (outside the files owned): the 401 handler skips `/auth/login`, or the
  wrong-password message could never show. The signed-in screens' 401 behaviour is unchanged.
- `frontend/src/app/modules/reviews/components/ReviewsSection.tsx:44` (outside the files owned): the read-only stars
  are one `role="img"` named "N din 5 stele" instead of five spans each labelled "N stele"; the review shows on the
  detail.
- `frontend/e2e/shell.spec.ts:98` and `frontend/e2e/overlays.spec.ts:33`: they name the sentence-case strings;
  overlays takes `.first()` because both contact buttons now read "Contactează autorul".
- `frontend/public/locales/ro/common.json:465` and `en/common.json:289`: the buy button's `aria-label` now matches its
  visible words ("Cumpără pentru … RON"), so the name contains the label after the promoted row changed the label.
- Two more dead controls than the brief named: the gallery's share (`ListingGallery.tsx:25`) and "Raportează anunțul"
  (`ListingDetailPage.tsx:386`).
- `Input` is shared with the signed-in forms: they gain the same `aria-describedby` and alert, nothing else.
- The keyboard walk is scripted, not by hand: the brief asks for a walk by hand, and nobody looked at each ring. The
  script's ring test is the one `focus-ring.spec.ts` uses, which passes on every screen.
- The shots folder `corpus/verify/` is new; the repo had no place for a brief's verification shots.

**Left for brief 34.** The dashboard's overflow at 390 above; `/favorite` and `/comenzi` (brief 32's notes); the
signed-in screens in `a11y.spec.ts`, including the detail signed in.
