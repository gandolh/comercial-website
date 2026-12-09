# The cookie banner drops focus when it closes

**Status:** promoted

Promoted 2026-12-09 to [brief 38](../briefs/todo/38-the-cookie-banner-keeps-focus-in-the-page-and-the-user-menu-lists-comenzile-mele.md).

Captured 2026-12-02, during brief 33's keyboard walk.

The cookie banner (`frontend/src/core/components/ui/CookieConsent.tsx`) is a non-modal dialog rendered last in the
shell (`frontend/src/core/components/layout/MainLayout.tsx`), fixed to the bottom of the screen.

- Tab reaches it last: on Home it is stop 53, after the footer (and the bottom bar at 390), though it is on screen from
  the first load.
- When it closes, by Esc, "Acceptă toate" or "Respinge toate", it unmounts with focus inside it, and focus falls to
  the page body. The next Tab starts again from the end of the page.

A fix is small but touches the shell's order: move focus somewhere sensible on close (the page's `main`, as the skip
link does, or the element focused before), and decide whether the banner comes earlier in the Tab order (after the skip
link). `a11y.spec.ts` checks that the skip link is the first Tab stop and that Esc closes the banner, so a change keeps
both and adds a check for where focus lands.
