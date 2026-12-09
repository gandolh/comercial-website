# Task 38: The cookie banner keeps focus in the page, and the user menu lists Comenzile mele

**Depends on:** 33 (`a11y.spec.ts` and its keyboard checks), 34 (the orders link on the dashboard).
**Builder:** Sonnet: one small shell component change, one menu item, and e2e checks.
**Before you start:** run `brief-board guide` ([corpus/CLAUDE.md](../../CLAUDE.md)).

Filed 2026-12-09 from two todos, [the cookie banner drops focus](../../../todos/the-cookie-banner-drops-focus.md) and
[the user menu has no orders](../../../todos/the-user-menu-has-no-orders.md). After this brief, the banner is the second
Tab stop, closing it from the keyboard leaves focus in the page, and a signed-in buyer finds Comenzile mele in the
account menu.

## Context

Checked against the code on 2026-12-09.

- `MainLayout.tsx:34` renders `CookieConsent` last, after the footer and the bottom bar, so Tab reaches the banner after
  every other stop although it is fixed to the bottom of the screen from the first load.
- `CookieConsent.tsx` closes by `setVisible(false)` (Esc at line 25, accept at 12, reject at 17) and returns `null`, so
  focus inside it falls to the body.
- `Navbar.tsx:33-55`: the account menu lists Contul meu, Anunțurile mele, Setări and Deconectare. The dashboard's quick
  action links to `/comenzi` (`DashboardPage.tsx:162`).
- `a11y.spec.ts` checks that the skip link is the first Tab stop and that Esc closes the banner.

## Decisions

All settled, none open. The controller's calls (2026-12-09), quoted:

- "The banner comes right after the skip link in the Tab order. Render it in the DOM right after the skip link, still
  fixed to the bottom of the screen. The skip link stays the first Tab stop."
- "When the banner closes (Esc, 'Acceptă toate', 'Respinge toate') with focus inside it, focus moves back to the element
  that had focus just before it entered the banner (focusin's relatedTarget). That holds only if the element is still in
  the document and isn't the skip link; otherwise focus goes to the page's `main`, the same target the skip link uses.
  If focus wasn't inside the banner, it stays where it is."
- "a11y.spec.ts keeps its two checks, and adds: Tab from the skip link reaches the banner next; closing the banner from
  the keyboard leaves focus on `main`, or on the element it came from, never on body. See the new checks fail first."
- "Comenzile mele goes in Navbar.tsx's account menu, between Anunțurile mele and Setări, linking to the same orders route
  as the dashboard's quick action. A test that the menu lists it and that it navigates."
- "Change nothing else in the shell. Change no copy other than the new menu item."
- "Deploy: frontend only: `node cli.ts piataro deploy` from vps-deploy."

## Steps

1. Tests first, in `frontend/e2e/a11y.spec.ts`: Tab from the skip link reaches the banner next; closing the banner by
   Esc, and by each button, from the keyboard leaves focus on `main` or on the element it came from, never on body;
   the account menu lists Comenzile mele and choosing it opens `/comenzi`. Run them on today's code and see the focus
   and menu checks fail.
2. `MainLayout.tsx`: move `<CookieConsent />` to right after `<SkipLink />`.
3. `CookieConsent.tsx`: record the `relatedTarget` of the banner's `focusin`; on close, if focus is inside the banner,
   restore it as decided; the focus move runs once the banner has unmounted.
4. `Navbar.tsx`: the menu item `orders` (label "Comenzile mele", icon `receipt_long`, `navigate("/comenzi")`).

## Files you OWN

`frontend/src/core/components/ui/CookieConsent.tsx`, `frontend/src/core/components/layout/MainLayout.tsx`,
`frontend/src/core/components/layout/Navbar.tsx`, `frontend/e2e/a11y.spec.ts`, and the corpus files.

## Acceptance

- The new focus and menu checks failed before the change and pass after; the skip-link and Esc checks still pass.
- `npm run check` exits 0. Playwright: `a11y.spec.ts` only (scratch stack, every server stopped).

## Owner steps

`node cli.ts piataro deploy` from vps-deploy.

## Outcome (2026-12-09)

Built as written. `CookieConsent` renders right after `SkipLink`; it keeps the `relatedTarget` of the focus that entered
it and, on any close with focus inside, restores that element (if still connected and not the skip link) or focuses
`main`. The menu item `orders` sits between Anunțurile mele and Setări. Six new checks in `a11y.spec.ts` (Tab reaches the
banner second; Esc and each button leave focus on `main`; focus returns to its origin; the menu lists and opens the
orders) failed on the old code and pass; the whole file passes (123). The full check exits 0.
