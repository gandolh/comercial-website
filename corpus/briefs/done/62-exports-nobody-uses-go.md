# Task 62: Exports nobody uses go

**Depends on:** none.

**Builder:** Sonnet: deletions with a check after each.

**Before you start:** run `brief-board guide`.

Filed 2026-12-22 by an improvements sweep over the estate's repos. The code was read again before filing. Line numbers
are from that day.

## Context

Ten exported names in Mercatus appear nowhere but in their own line, and six components are never shown. They go.

Found on 2026-12-22 by listing every export and searching the repo for its name, tests included:

- `backend/app/src/db/bundles-store.ts`: `BundleItemRow` (the export only)
- `frontend/src/app/modules/auth/services/auth.ts`: `resendVerification`
- `frontend/src/app/modules/categories/types/index.ts`: `PAGE_SIZE`, `ListingsResponse`
- `frontend/src/app/modules/create-listing/schemas.ts`: `categoryStepSchema`, `CategorySlug`
- `frontend/src/app/modules/settings/hooks/useProfile.ts`: `useAvatarUpload`, and `uploadAvatar`, which only it calls
- `frontend/src/core/lib/formatters.ts`: `formatDate`
- `frontend/src/app/apis/locationsApi.ts`: the whole file. Only `CityAutocomplete` uses it, and the server has no
  `/locations` routes
- `frontend/src/app/routes/index.tsx`: `AppRouter`
- `frontend/src/core/components/ui/`: `CityAutocomplete`, `Alert`, `Avatar`, `Tooltip`, `ProgressBar` and `Pagination`,
  which only `index.ts` names. The `Pagination` in use is the one in `modules/categories/components/`

## Decisions

All settled. None is open.

- **Delete the code, or only the word `export`** where the same file uses the name.
- **Brief 16 already removed the avatar uploader and the resend button on purpose.** These are what was left of them.
  Their backend routes stay.
- **`fetchSellerPhone` isn't on the list.** Task 64 removes it with its route.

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

## Outcome (2026-12-22)

- Each listed name was searched again and removed, with `locationsApi.ts` and the six components.
- One level down went too: `CATEGORY_SLUGS`, `AvatarUploadResponse`, `UploadAvatarOptions` and an unused type import.
- `BundleItemRow` went whole, not only its `export`: nothing in its file used it.
- The frontend builds, its vitest files and `check:conventions` pass.
