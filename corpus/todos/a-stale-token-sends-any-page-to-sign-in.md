# A stale token sends any page to sign in

**Status:** promoted (brief 36, built and closed 2026-12-09)

> Promoted to [brief 36](../briefs/done/36-a-stale-token-stays-quiet-and-addresses-carry-plain-numbers.md) on 2026-12-09.

Captured 2026-12-02, reading the 401 handler after brief 34 gave it the way back.

`frontend/src/core/lib/axios.ts:17` sends every 401 (except the sign-in call) to `/autentificare?next=<here>`. With a
stale token in storage, the first load asks `/users/me` (`frontend/src/core/lib/auth.ts:46`) and gets a 401, so a
visit to a public page (Home, a listing) also lands on sign in, though it needs no account. On the sign-in page itself
the handler records `next=/autentificare`, and `useLoginMutation` (`frontend/src/app/modules/auth/hooks/useLoginMutation.ts:15`)
then returns to the sign-in form after a good password. Found by reading the code; brief 34's walk checked the stale
token only on `/cont/anunturi`, where landing on sign in is right.

A fix lets the hydrate call's 401 clear the token without moving the page (the signed-in routes' guard,
`frontend/src/app/routes/RequireSignIn.tsx`, already sends those to sign in), skips the redirect on `/autentificare`,
and keeps `next` to paths inside the app.
