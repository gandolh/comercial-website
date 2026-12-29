# The wiki describes account pages that are gone

**Status:** open

Captured 2026-12-29, reading the wiki beside the code for briefs 98 and 99. None of it changes what the site does: the
pages below say things the code no longer does, and a reader who trusts them goes looking for what isn't there.

- `corpus/wiki/user.md`, "Auth flow": step 1 says `POST /auth/register` creates an account. It answers forbidden
  (`backend/app/src/features/auth/routes.ts`), since accounts come through Ward.
- `corpus/wiki/user.md` (the same list) and `corpus/wiki/stack.md` ("Auth"): both name `core/auth/`, which was folded
  into `backend/app/src`.
- `corpus/wiki/accounts-and-profiles.md`, "Password reset UI": describes `ForgotPasswordPage` as if it were there.
  The web app has no such page, and the same wiki page says further down that the reset is gone.
- `corpus/wiki/accounts-and-profiles.md`, "Resolved follow-ups": says callers use `uploadAvatar`. No such function is
  in `frontend/src`.
- `frontend/src/app/modules/settings/services/profile.ts`: `avatar_s3_key` is in the type, and nothing in
  `frontend/src` sends it. The site has no upload button for a profile picture; whether it gets one is a design
  question, and the field goes or stays with that answer.

To do: correct the four wiki places from the code, and decide the last point with the profile page's next change.
