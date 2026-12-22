# Task 62: Exports nobody uses go

**Depends on:** none.

**Builder:** Sonnet: deletions with a check after each.

**Before you start:** run `brief-board guide`.

Filed 2026-12-22 by an improvements sweep over the estate's repos. The code was read again before filing. Line numbers
are from that day.

## Context

Ten exported names in Mercatus appear nowhere but in their own line. They go.

Found on 2026-12-22 by listing every export and searching the repo for its name, tests included:

- `backend/app/src/db/bundles-store.ts`: `BundleItemRow` (the export only)
- `frontend/src/app/modules/auth/services/auth.ts`: `resendVerification`
- `frontend/src/app/modules/categories/types/index.ts`: `PAGE_SIZE`, `ListingsResponse`
- `frontend/src/app/modules/create-listing/schemas.ts`: `categoryStepSchema`, `CategorySlug`
- `frontend/src/app/modules/settings/hooks/useProfile.ts`: `useAvatarUpload`, and `uploadAvatar`, which only it calls
- `frontend/src/core/lib/formatters.ts`: `formatDate`
- `frontend/src/app/apis/locationsApi.ts`: `City`
- `frontend/src/app/routes/index.tsx`: `AppRouter`

## Decisions

All settled. None is open.

- **Delete the code, or only the word `export`** where the same file uses the name.
- **Brief 16 already removed the avatar uploader and the resend button on purpose.** These are what was left of them.
  Their backend routes stay.
- **`fetchSellerPhone` stays.** Its button was lost in a rewrite, and the owner decides whether it comes back.

## Files you OWN

- The files above

## Files you must NOT touch

- `backend/app/src/features/`

## What to do

1. For each name, search the whole repo again, then delete.
2. Follow what becomes unused because of it, one level down.

## Acceptance

- None of the names is left, except where the file itself uses it.
- `npm run check` exits 0, and the bundle still builds. Nothing to deploy on its own.
