# The mails' links lead to pages that aren't there

**Status:** open

Captured 2026-12-27, noticed during tasks 95 to 97. The first point was opened in a browser walk; the other two were read in the code.

- The button in the reminder mail and in the first-download mail links to `/anunt/<id>` (`listingLink` in
  `backend/app/src/lib/email.ts`, twice). The site's page for a listing is `/anunturi/:id`
  (`frontend/src/app/modules/listings/routes/index.tsx`), so the button opens "Not Found". The repair is the path in
  those two lines, with a test that the mail's link is a route the web app has.
- The same mails' unsubscribe link goes to `/setari/notificari?unsubscribe=<id>` (three places in `email.ts`). The web
  app has no such route: settings are at `/cont/setari`. What the link should do (open the settings, or switch the mails
  off at once and say so) is a choice a person sees, so it needs a drawing and the owner's yes.
- An uploaded profile picture is stored as a bare key, and `GET /users/me` and `GET /users/:id` answer it bare
  (`backend/app/src/features/users/routes.ts`), while listings and conversations answer the full address. The public
  profile page reads the one from `GET /users/:id`
  (`frontend/src/app/modules/public-profile/pages/PublicProfilePage.tsx`), so an uploaded picture shows there as a broken
  picture. No page reads the one from `GET /users/me`.

**Sorted on 2026-12-29.** The first point is [task 98](../briefs/todo/98-the-mails-button-opens-the-listing.md), and the third is
[task 99](../briefs/todo/99-an-uploaded-profile-picture-shows-on-the-profile.md), which also takes the reply to a sign-in. The second point, the
unsubscribe link, stays: it waits until the site sends mail (today it prints each mail to its log), and what the link
does then needs a drawing and the owner's yes.
