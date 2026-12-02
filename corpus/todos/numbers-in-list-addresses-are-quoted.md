# Numbers in list addresses are quoted

**Status:** open

Captured 2026-12-02, during brief 33's function walk.

Page 2 of the search list opens as `/anunturi?pagina=%222%22`, not `?pagina=2` (seen in the browser; the category page
sets `pagina` the same way). `useSearchParams` in `frontend/src/core/lib/router.ts` hands TanStack Router string
values, and the router's default search serializer JSON-quotes a string that looks like a number so that it reads back
as a string. Reading works (a typed `?pagina=2` also opens page 2), so nothing breaks; the addresses are ugly to share.
Any other numeric search value written through the same wrapper (the price filter's bounds) likely does the same.

A fix is a custom `stringifySearch` / `parseSearch` on the router, or numbers passed as numbers. It touches the shared
router wrapper that every list uses, so it is its own small brief with the list specs re-run.
