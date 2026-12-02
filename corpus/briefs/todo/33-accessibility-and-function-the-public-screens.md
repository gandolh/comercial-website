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
