# Numbers in list addresses are quoted

**Status:** promoted (brief 36, built and closed 2026-12-09)

> Promoted to [brief 36](../briefs/done/36-a-stale-token-stays-quiet-and-addresses-carry-plain-numbers.md) on 2026-12-09.

Captured 2026-12-02, during brief 33's function walk.

Page 2 of the search list opens as `/anunturi?pagina=%222%22`, not `?pagina=2` (seen in the browser; the category page
sets `pagina` the same way). `useSearchParams` in `frontend/src/core/lib/router.ts` hands TanStack Router string
values, and the router's default search serializer JSON-quotes a string that looks like a number so that it reads back
as a string. Reading works (a typed `?pagina=2` also opens page 2), so nothing breaks; the addresses are ugly to share.
Any other numeric search value written through the same wrapper (the price filter's bounds) likely does the same.

A fix is a custom `stringifySearch` / `parseSearch` on the router, or numbers passed as numbers. It touches the shared
router wrapper that every list uses, so it is its own small brief with the list specs re-run.

Brief 34 (2026-12-02) found the reading side of the same default: the router parses a search value that is all digits
as a number, so the seed's order id `30000000000000000000000000000002` reads back as `3e+31`. The sign-in return path
first carried that form; `RequireSignIn` (`frontend/src/app/routes/RequireSignIn.tsx`) now builds it from
`window.location` instead, and the payment confirmation already reads `order_id` that way. Real ids are random and
rarely all digits, so only the seed's ids show it. The same `parseSearch` fix covers both.
