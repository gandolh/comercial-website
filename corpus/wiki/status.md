---
summary: Dated snapshot (2026-11-23) — Mercatus (PiațăRo until 2026-11-21) as a deployed demo; live, with a web build of 2026-12-22 (checked 2026-12-25); a line per brief, and the owner's steps.
updated: 2026-12-29
---

# Status — 2026-11-13

Built in April-May 2026 and paused since 2026-05-29; README and docs added 2026-10-16; security
updates 2026-10-23. On 2026-11-03 the owner decided it becomes a deployed demo
([decisions.md](decisions.md)), and briefs 02-09 made it one.

It's live, checked on 2026-12-25: the web app being served was built on 2026-12-22, with the Mercatus name and the Roman
identity in it, and the API answers. "Ready for deploy" below is what each brief said on the day it was done. Which
server change is out wasn't checked.

## Briefs

- 01 (done): the corpus moved to the corpus-flow layout.
- 02 (done): the add-listing flow, `GET /me/listings`, 401 on a bad token, the safety tip, `.env`, the docs.
- 03 (done): no seeded accounts outside `npm run seed:dev`; paid files in `ASSETS_DIR`, off `/uploads/`.
- 04 (done): Stripe and the payment webhook removed; payments are simulated only.
- 05 (done): sign-up closed, `npm run create-owner`, Sign in with Ward linked by subject from Settings.
- 06 (done): the simulated payout ledger at 2.5%, the Câștiguri section; the dashboard loads again.
- 07 (done): `npm run seed:samples`, nine sample listings that never expire.
- 08 (done): `PIATARO_BASE`, the frontend at `/piataro/` and the API at `/piataro-api` (`apiUrl()`).
- 09 (done): the API's container (`infrastructure/`) and vps-deploy's `piataro` stack.
- 10 (done): Base UI 1.9.0, pinned exactly in `frontend/`.
- 11 (done, ready for deploy): the house style and its harness: vendored `vendor/house-style/` 1.1.0, Prettier at 120, `npm run check` and `check:fast`, ESLint with typed rules in both projects, TypeScript 6.0.3 in the backend, `.claude/rules/`. Warnings held for later were cleared by brief 17 ([todos/house-style-warnings.md](../todos/house-style-warnings.md)).
- 12 (done, ready for deploy): Base UI by the conventions, and a Light / Dark / System theme switch in the footer: wrappers for `Modal`, `ConfirmDialog`, `Dropdown`, `Tooltip`, `Switch`, `Checkbox`, `RadioGroup`, `Accordion` and a `Toast` behind sonner's call shape (sonner removed); role tokens for colour, shadow and z; `check-base-ui` 0 and strict; the first frontend tests. The dark values are the brief's default, for the owner to look at.
- 13 (done, ready for deploy): the server in the house code structure: zod 4.6.7, `config.ts` the one reader of the environment (`JWT_SECRET` required), `server.ts` / `app.ts` with close-with-grace, `core` as `plugins/` + `lib/` + `db/`, `features/<name>/`, a zod schema with a response schema on every JSON route, Fastify's own 4xx no longer 500, `check-structure` strict at 0.
- 14 (done, ready for deploy): the redesign "The filter band", approved on the estate board 2026-11-13: Schibsted Grotesk, Voroneț azure with a navy shell, a raised filter band on the category and search screens with a phone `Filtre` sheet (picks apply together from `Aplică filtrele`), a five-place bottom bar on phones, home, detail and every undrawn screen restyled; Playwright specs for focus, motion, 390 overflow, the theme, the filters and the overlays; contrast tested over both themes. `Mai multe filtre` waits for a fourth facet. [Brief 14](../briefs/done/14-a-redesign-with-hallmark-on-the-estate-board.md).
- 15 (done, ready for deploy): replies that say less: the conversation summary's counterparty is id, display name and avatar only, its flags booleans; the asset upload has no `s3_key`; the avatar upload's `public_url` carries `/uploads/`. [Brief 15](../briefs/done/15-replies-that-say-less.md).
- 16 (done, ready for deploy): the change-password form is on the account settings page (`Securitate`), the new password at least 12 characters, errors in Romanian; eleven never-wired frontend files deleted, knip's ignore list gone. [Brief 16](../briefs/done/16-wire-the-password-form-and-delete-the-dead-files.md).
- 17 (done, ready for deploy): the held house-style warnings cleared: `no-misused-promises`, `no-explicit-any`, `no-console` are errors again, the hook warnings fixed, `AppContext.log` added. Left: 19 test non-null assertions, knip's three dependency notes. [Brief 17](../briefs/done/17-the-house-style-warnings.md).
- 18 (done, ready for deploy): `backend/core` folded into `backend/app` (`plugins/`, `lib/`, `db/` beside `features/`; one package, one `tsc -b`, Dockerfile without the core stage). [Brief 18](../briefs/done/18-fold-backend-core-into-backend-app.md).
- 19 (done, ready for deploy): linking Ward asks for the local password: `POST /auth/ward/link-ticket` takes `current_password` (422 / 403), `WardSection` has the field and the messages. [Brief 19](../briefs/done/19-linking-ward-asks-for-the-password.md).
- 20 (done, ready for deploy): wrong password tries are limited on sign-in, change password and the Ward link ticket: 10 per 15 minutes per address, 20 per hour per account, 429 with `Retry-After`, a Romanian message in the three forms. [Brief 20](../briefs/done/20-wrong-password-tries-are-limited.md). Follow-up 2026-11-19: tries are counted before the slow password check, so a burst of parallel wrong tries gets no more than the limit (`AttemptLimiter.begin`).
- 21 (done, ready for deploy): the Roman identity's tokens and type: Cinzel (`--font-cap`) and Alegreya Sans self-hosted, lining figures and a 0.5 size adjust at the root, porphyry, vexillum red with its own `action-fill`, gold and bronze (`gold-ink`), the niche fill, 6px radii, porphyry shadows; Button and the verified Badge; contrast over both themes; `e2e/identity.spec.ts`. The owner approved the row on 2026-11-21. [Brief 21](../briefs/done/21-the-roman-identity-tokens-and-type.md), [roman-identity.md](roman-identity.md).
- 22 (done, ready for deploy): the Roman shell: `core/components/brand/` (`BRAND`, the one name constant; `Wordmark`, `Laurel`, `Frieze`), the gold current-place underline and gold focus rings on the porphyry bar, the frieze under the bar and over the footer, the footer's year from `toRoman` with the Arabic year for screen readers; `e2e/shell.spec.ts`. [Brief 22](../briefs/done/22-the-roman-shell.md).
- 23 (done, ready for deploy): Home as an inscription: the search in a tabula ansata on the tufa band between two fluted columns (from 1000px), the Cinzel title on one line, arched category niches, Cinzel section heads over a gold rule, bronze card prices with a smaller RON and the verified chip on every card, the porphyry sell band with its wreath; the first screens hold (hero ends at y 337 at 1280 × 800, six tiles whole at 390 × 844); `e2e/home.spec.ts`. [Brief 23](../briefs/done/23-home-as-an-inscription.md).
- 24 (done, ready for deploy): category and search in the Roman identity: the band's gold rule, Cinzel titles that wrap balanced and never truncate (a query title stays Alegreya Sans), the filter-count badge as a tint, Filtre the phone's one red fill, bronze prices and the verified chip in the list view, the count in Romanian plural forms (`search.count`, "de" from 20); `e2e/category.spec.ts`. [Brief 24](../briefs/done/24-category-and-search-in-the-roman-identity.md).
- 25 (done, ready for deploy): listing detail as drawn (Cinzel section titles over a gold rule, the bronze price, one red fill, the verified seller chip) and every other screen by the identity's rules (Cinzel fixed titles, one red fill per screen on `action-fill`, selected states as tints, no decorative red, tabular figures), in seven screen-group commits; `e2e/screens.spec.ts` over the 25 screens; `design/design-system/roman-identity.json`, the root `CLAUDE.md`, `README.md` and `design/README.md` name the Roman identity. [Brief 25](../briefs/done/25-detail-and-the-undrawn-screens-in-the-roman-identity.md).
- 26 (done, ready for deploy): the visible product is Mercatus: `BRAND`, the wordmark MERCATVS ("Mercatus, acasă"), the tab title, the footer, the sign-in card, the legal pages, the Ward messages, the sample files' text, the README (its five images retaken) and the docs; the paths, packages and stack keep `piataro`/`my-olx`; `e2e/rename.spec.ts`. [Brief 26](../briefs/done/26-rename-the-product-to-mercatus.md).
- 27 (done, ready for deploy): the code name my-olx is retired: `@mercatus/app`, `mercatus-backend`, the database file `mercatus.db`, Mercatus in the legal pages and the new-message email, the contact addresses `@mercatus.example` with a line on Contact saying they are examples; `e2e/rename.spec.ts` checks the six legal pages. [Brief 27](../briefs/done/27-retire-the-code-name-my-olx.md).
- 28 (done, ready for deploy): Termeni section 4 cites OUG 34/2014 art. 9 alin. (1) and art. 16 alin. (1) lit. m) with its three conditions (GEO 141/2021 gone); section 8's SAL item links ANPC's SAL platform and the closed ODR link is gone; `e2e/legal-citations.spec.ts`. Open owner decision: a consent tick at checkout. [Brief 28](../briefs/done/28-the-terms-cite-the-right-consumer-law.md).
- 30 (done, ready for deploy): the colour mode is kept under `piataro.theme` instead of the bare `theme` that seven apps on the shared domain wrote; the old value carries over once, in the boot script and the store, and the bare key is never written. [Brief 30](../briefs/done/30-the-colour-mode-is-kept-under-its-own-key.md).
- 31 (research, nothing changed): what an unslop pass would change in the UI text and look, 2026-12-01: 99 word findings (74 Change, 7 Owner, 18 Keep) and 20 look findings (9 Change, 2 Owner, 9 Keep); [ai-tells](ai-tells.md), the Change rows in [the todo](../todos/unslop-the-ui.md), waiting for the owner's go.
- 35 (done, ready for deploy): the invoice generator (`/facturi`, PDF and e-Factura XML) and the ANAF company lookup are gone from the frontend and the API, and the About page lost its "Ce vindem" and "De ce Mercatus?" sections; the migrations and live tables stay. [Brief 35](../briefs/done/35-mercatus-drops-the-invoice-generator-and-the-about-pages-pitch.md).
- 32 (done, dev-only): `seed:dev` also adds a TypeScript step with six accounts, 41 more listings across the thirteen categories, generated pictures, orders, reviews, messages and favorites; `PIATARO_E2E_PASSWORD` sets the dev accounts' password. Nothing ships to the server. [Brief 32](../briefs/done/32-a-richer-dev-seed-for-every-screen.md).
- 33 (done, ready for deploy): the public screens pass axe (serious and critical, tags `wcag2a`, `wcag2aa`, `wcag21aa`) at 1280 and 390 in both themes, in `e2e/a11y.spec.ts` with `@axe-core/playwright` 4.14.1; a skip link lands on `main`; the dead controls are wired (how it works, share, email, report) or gone (notifications); the home search no longer leaves on the first key, a seller's profile lists their listings, and a wrong password is said on the sign-in page instead of reloading it. Four todos filed (the listing page's reading order, the cookie banner's lost focus, the help page's untrue answers, quoted numbers in list addresses); the dashboard's overflow at 390, older than 33, is left to 34. [Brief 33](../briefs/done/33-accessibility-and-function-the-public-screens.md).
- 34 (done, ready for deploy): the signed-in screens pass the same axe check (12 screens, 1280 and 390, light and dark, in `e2e/a11y.spec.ts`), and the eight things the owner does behind the sign-in (sell, buy, talk, review, earn, keep, settings, sign out and back) were walked at both widths on the scratch seed and work. Fixed on the way: Favorites listed nothing, Orders showed ids (the API names each order's listing), an edit, pause or activate said it failed, contacting a seller opened nothing, another buyer's review showed as yours, the unread mark stayed, the wizard jumped steps, signed-in pages lost the way back after sign in, and the dashboard overflowed at 390. Six todos filed (orders deleted with their listing, drafts using the weekly limit, drag-only picture order, the edit page's files, orders missing from the user menu, a stale token on public pages). [Brief 34](../briefs/done/34-accessibility-and-function-the-signed-in-screens.md).
- 36 (done, ready for deploy): a stale token no longer sends a public page to sign in (the load-time `/users/me` call answers its own 401), the sign-in page never redirects to itself, and the way back after sign in stays inside the app; list addresses carry plain numbers (`?pagina=2`), and an all-digit id reads back whole. Frontend only. [Brief 36](../briefs/done/36-a-stale-token-stays-quiet-and-addresses-carry-plain-numbers.md).
- 37 (done, ready for deploy): the weekly limit counts listings published in the last 7 days (new `listings.published_at`, backfilled), not drafts, so 5 a week publish as the business rules say; `isSignInPath` ignores case. [Brief 37](../briefs/done/37-only-published-listings-count-toward-the-weekly-limit.md).
- 38 (done, ready for deploy): the cookie banner is the second Tab stop and returns focus on close; the account menu lists Comenzile mele. [Brief 38](../briefs/done/38-the-cookie-banner-keeps-focus-in-the-page-and-the-user-menu-lists-comenzile-mele.md).
- 39 (done, ready for deploy): deleting a listing with any order hides it (new `listings.deleted_at`) instead of deleting it, so the buyer keeps the order and the files and the seller keeps the sale and the balance; a hidden listing answers 404 everywhere else, and Comenzile mele lists its files to download; activate on a never-published draft runs the publish checks. [Brief 39](../briefs/done/39-deleting-a-sold-listing-hides-it-and-activating-a-draft-checks-what-publishing-checks.md).
- 40 (done, ready for deploy): public lists of a seller show only published, unexpired listings unless the seller is signed in; the stats' weekly count follows the publish rule; a bundle-only child hides on delete; hidden listings leave favourites, plain-text their conversation and send no download email; the listing page's download saves the file (it saved `undefined.html`). [Brief 40](../briefs/done/40-public-reads-show-only-published-listings-and-the-hidden-listings-loose-ends.md).
- 41 (done, ready for deploy): Ajutor drops the four questions about sign-up, password reset, payment methods and a malware refund; the download answer points at Comenzile mele. Frontend only. [Brief 41](../briefs/done/41-the-help-page-answers-only-what-the-demo-does.md).
- 43 (done, ready for deploy): pictures in the gallery editor (create wizard and edit page) move by "Mută mai devreme" / "Mută mai târziu" buttons, announced, focus kept; dragging stays. Frontend only. [Brief 43](../briefs/done/43-pictures-move-earlier-or-later-by-button.md).
- 44 (done, ready for deploy): the listing page's source follows the phone's visual order (title before description and paywall; Tab reaches the pricing card first); desktop columns are floats. Frontend only. [Brief 44](../briefs/done/44-the-listing-page-reads-in-the-order-it-looks.md).
- 46 (done, ready for deploy): the pricing card hides Download unless the server would serve the file (`can_download` on the listing detail, one shared check). Needs `piataro all`. [Brief 46](../briefs/done/46-hide-download-on-a-listing-the-viewer-cannot-download.md).
- 47 (done, ready for deploy): public-reads leftovers closed: bundle order children in Comenzile mele, no `active` on `GET /listings`, `week_resets_at` from published_at, legacy download route removed. Needs `piataro all`. [Brief 47](../briefs/done/47-close-the-public-reads-leftovers.md).
- 49 (done, ready for deploy): the edit page adds and deletes the listing's files, past buyers download the new ones, and their order says `Fișiere actualizate pe …`. One migration. Needs `piataro all`. [Brief 49](../briefs/done/49-the-edit-page-changes-the-files.md).
- 50 (done, ready for deploy): a failed order or review shows the Romanian text, never the server's English. Needs `piataro deploy`. [Brief 50](../briefs/done/50-error-text-shown-to-the-user-is-always-romanian.md).
- 51 (done, ready for deploy): Home and the category page drop the claims a demo cannot back, and `Resetează filtrele` is the one wording. Needs `piataro deploy`. [Brief 51](../briefs/done/51-the-home-claims-and-the-reset-filters-wording.md).
- 52 (done, ready for deploy): `npm audit` at 0 in all three folders: `better-sqlite3` 13.2.0, `@fastify/static` 10.1.10, `zod` 4.6.7, `i18next` 26.7.2, house-style 1.9.0, the image on Node 24.24.0 (Node 26.15.0 in brief 53). Needs `piataro all`, once with brief 53. [Brief 52](../briefs/done/52-security-updates-node-24-24-0-sqlite-13-zod-and-i18next.md).
- 53 (done, ready for deploy): Node 26.15.0 and npm 11.21.3 in `.nvmrc`, `engines`, the image and `@types/node`; same tests as brief 52. Needs `piataro all`, once with brief 52. [Brief 53](../briefs/done/53-node-26-15-0-and-npm-11-21-3-in-the-image-and-locally.md).
- 54 (done, ready for deploy): the image no longer installs `python3 make g++`, and drops `better-sqlite3`'s foreign prebuilds; root `description` and image label say Mercatus. Needs `piataro server`, whenever the stack next goes out. [Brief 54](../briefs/done/54-the-image-drops-the-build-tools-nothing-compiles-with.md).
- 55 (done, ready for deploy): Ward's vendored library is 1.3.0 (was 0.4.0; 1.4.0 since 2026-12-25); a sign-in cancelled at Ward shows a quiet Romanian line. Needs `piataro all`. [Brief 55](../briefs/done/55-ward-1-3-0-in-place-of-0-4-0.md).
- 56 (done): house-style 1.10.0; `check` and `check:fast` call the vendored runner and fast check, the repo's own copies are deleted. [Brief 56](../briefs/done/56-house-style-1-10-0-the-vendored-check-and-fast-check.md).
- 67 (done, ready for deploy): the format, licence, verified and price filters of the search answer right. Needs `piataro server`. [Brief 67](../briefs/done/67-the-search-filters-filter.md).
- 63 (done, ready for deploy): a failed load says so and offers a retry, and a failed send, payout or review deletion says so. Needs `piataro deploy`. [Brief 63](../briefs/done/63-the-inbox-says-when-it-could-not-load.md).
- 62 (done): the exports and the six components nobody used are gone. Nothing to deploy on its own. [Brief 62](../briefs/done/62-exports-nobody-uses-go.md).
- 71 (done, ready for deploy): a download survives a long pause, an upload over 500 MB or broken off leaves nothing, and deleting an unsold listing removes its files. Needs `piataro all`. [Brief 71](../briefs/done/71-long-transfers-finish-or-say-so.md).
- 69 (done, ready for deploy): a conversation opens on its messages, server times show in local time, and a server fault is not a missing listing. Needs `piataro deploy`. [Brief 69](../briefs/done/69-a-conversation-opens-on-its-messages-and-times-are-local.md).
- 66 (done, ready for deploy): the account page shows and keeps the whole profile, a failed start keeps the token and offers a retry, and a listing page keeps what is being typed when it refetches. Needs `piataro deploy`. [Brief 66](../briefs/done/66-the-account-page-shows-and-keeps-the-whole-profile.md).
- 61 (done, ready for deploy): a phone number is verified with the code from the server's log; five wrong guesses end a code. Needs `piataro all`. [Brief 61](../briefs/done/61-a-phone-number-can-be-verified.md).
- 60 (done, ready for deploy): deleting a listing's first picture leaves the next as its cover, and a migration repairs the listings without one. Needs `piataro server`. [Brief 60](../briefs/done/60-a-listing-keeps-a-cover-when-its-first-picture-goes.md).
- 68 (done, ready for deploy): the wizard waits for each save and does not publish without a price answer; a draft's 30 days start at its first publish; no price below 0; a waiting order follows the price; a listing with files can be bought. Needs `piataro all`. [Brief 68](../briefs/done/68-a-listing-goes-live-with-its-price-and-its-30-days.md).
- 59 (done, ready for deploy): an expired listing leaves the search, the lists and the counts at its hour, and the reminders see the last day. Needs `piataro server`. [Brief 59](../briefs/done/59-an-expired-listing-leaves-the-shop-at-its-hour.md).
- 73 (done): the password limit tests check a cheap hash, so they take a fraction of the processor time; production hashing is unchanged. No deploy. [Brief 73](../briefs/done/73-the-password-tests-hash-cheaply.md).
- 58 (done, ready for deploy): a file named with ș, ț or ă downloads, and a missing file counts no download. Needs `piataro server`. [Brief 58](../briefs/done/58-a-file-with-a-romanian-name-downloads.md).
- 64 (done, ready for deploy): the route that showed a seller's phone number is gone, and tests hold that no reply about a seller carries it. Needs `piataro all`. [Brief 64](../briefs/done/64-the-sellers-phone-route-goes.md)
- 57 (done): the way from Buy to the payout is model-checked (`verify-orders`), its paths are tests on the real routes, and `docs/user-flows.md` charts the four main flows. It found two faults, filed as briefs [90](../briefs/done/90-a-failed-checkout-leaves-the-order-waiting.md) (built) and [91](../briefs/done/91-a-sold-listing-keeps-a-file.md) (built). house-style 1.11.2. Nothing to deploy. [Brief 57](../briefs/done/57-a-checked-model-of-orders-and-payouts.md).
- 42 (done, dependency-only): `pino` and the router devtools leave the package files and their knip ignores go. No deploy. [Brief 42](../briefs/done/42-drop-the-two-unused-dependencies-and-their-knip-ignores.md).
- 72 (done): a table test holds that only the seller changes a listing and only its two people reach a conversation. No deploy. [Brief 72](../briefs/done/72-a-table-test-over-the-routes-that-change-a-listing.md).
- 65 (done, ready for deploy): a buyer downloads bought files from Comenzile mele also when the listing is paused or expired. Needs `piataro all`. [Brief 65](../briefs/done/65-a-buyer-reaches-the-files-of-a-paused-listing.md).
- 70 (done, ready for deploy): a seller reaches every listing of theirs: page buttons on "Anunțurile mele" and in the bundle editor, and a dashboard section with all that expire within 7 days. Needs `piataro all`. [Brief 70](../briefs/done/70-every-listing-of-yours-can-be-reached.md).
- 74 (done, ready for deploy): the legal pages say what the demo does, three of them say that it is a demo, and sign-in takes an email in any capitals. Needs `piataro all`. [Brief 74](../briefs/done/74-the-legal-pages-say-less-and-sign-in-ignores-capitals.md).
- 91 (done, ready for deploy): a listing that is active or was ordered keeps a file, and an empty listing can't be activated. Needs `piataro all`. [Brief 91](../briefs/done/91-a-sold-listing-keeps-a-file.md).
- 90 (done, ready for deploy): a checkout that fails leaves the order waiting, and the provider's error is logged. Needs `piataro server`. [Brief 90](../briefs/done/90-a-failed-checkout-leaves-the-order-waiting.md).
- 92 (done, ready for deploy): an expired listing sells nothing, a price of 0 reads "Gratuit", signing in leads back to the listing and Activate says why an expired listing needs renewing. Needs `piataro all`. [Brief 92](../briefs/done/92-buying-and-activating-look-at-the-date.md).
- 93 (done, ready for deploy): the server reads a stored time without a zone as UTC everywhere, so a listing keeps its last hours on a machine in any zone. Needs `piataro server`; the deployed site runs in UTC and shows no difference. [Brief 93](../briefs/done/93-a-time-without-a-zone-is-read-as-utc.md).
- 94 (done, ready for deploy): a listing marked as free passes the price step however often it is opened, and its price saves on the edit page. Needs `piataro deploy`. [Brief 94](../briefs/done/94-a-free-listing-passes-the-price-step-again.md).
- 95 (done, ready for deploy): the reminder mail names a listing's last day in Romania's time zone, where the server's UTC could date it the day before. Needs `piataro server`. [Brief 95](../briefs/done/95-the-reminder-mail-names-the-day-in-romania.md).
- 96 (done, ready for deploy): the price section of a listing's edit page is headed "Preț". Needs `piataro deploy`. [Brief 96](../briefs/done/96-the-edit-pages-price-section-is-headed-pret.md).
- 97 (done, ready for deploy): one function in the server's `lib/` writes the address of a stored picture, in place of four copies; every reply is as before. Needs `piataro server`. [Brief 97](../briefs/done/97-one-function-writes-a-pictures-address.md).
- 98 (done, ready for deploy): the button and the plain-text link in the expiry reminder and in the first-download mail lead to the listing's page, `/anunturi/<id>`. Needs `piataro server`; the site prints its mails to its log, so nobody sees a difference yet. [Brief 98](../briefs/done/98-the-mails-button-opens-the-listing.md).

## Owed by the owner

1. Push this repo and vps-deploy.
2. `npm ci` in this checkout's `frontend/` (brief 21 swapped Schibsted Grotesk for `@fontsource/cinzel` and `@fontsource/alegreya-sans` 5.3.0; brief 14 added `@playwright/test` 1.63.0) (the deploy builds it there; brief 11 changed its pins, brief 12 added `clsx`, `tailwind-merge` and `vitest` and dropped `sonner`), and in `backend/` (brief 13 moved zod to 4.6.7 and added the type provider, `fastify-plugin` and `close-with-grace`).
   Once per clone: `git config blame.ignoreRevsFile .git-blame-ignore-revs`.
3. In vps-deploy, `npm run setup -- --stack piataro`. It makes `JWT_SECRET` and the Ward client key in
   `secrets/piataro.env`, registers the piataro app at Ward, and asks for `OWNER_EMAIL`, `OWNER_NAME`
   and `OWNER_PASSWORD` (at least 12 characters).
4. `node cli.ts piataro all`. The pre-deploy needs sudo for `/srv/piataro-api` and the Caddyfile. The
   server phase seeds the samples and creates the owner's account. Both steps rerun on every deploy
   and change nothing the second time.
5. Open `https://<domain>/piataro/`, sign in, link Ward under **Setări**, sign out, and check that
   **Intră cu Ward** signs you back in: the one round trip not tried against a real Ward.

6. After brief 13's deploy: the API container turns healthy, `docker stop` on it ends at once (close-with-grace),
   and `/piataro-api/listings`, `/piataro-api/listings/featured` and a listing page answer 200; signed in,
   open Comenzile mele, Mesaje, Câștiguri and Setări once. A stored value outside a response schema
   would answer 500 there while `/health` stays green. If `JWT_SECRET` were ever missing,
   the container now exits at start with `JWT_SECRET environment variable is required`.

7. After briefs 21-26's deploy (ship them together, so no mixed look goes live): in Ward's client registry, set the
   piataro client's display name to Mercatus (this repo prints only its own text). The sample files already on the
   server keep "Fișier demonstrativ PiațăRo" inside their ZIPs: `seed:samples` writes a file only when it is missing,
   so delete `<ASSETS_DIR>/samples/*/*.zip` (on the server, `/srv/piataro-api/data/assets/samples/`) and the deploy's
   server phase writes them again, the same size. Any outside page that names the demo (a portfolio, a link list)
   needs the new name by hand.

8. Before brief 27's deploy, if the API has run on the box: the database file is now `mercatus.db`, so move the old
   one first, or the API starts on an empty file (the old one would stay where it is). On the server, as the services
   account (its own rootless daemon, as in [docs/deploy.md](../../docs/deploy.md)'s password reset), in
   `/srv/piataro-api`:
   `export DOCKER_HOST=unix:///run/user/$(id -u)/docker.sock && docker compose -f infrastructure/docker-compose.yml stop piataro-api`,
   then in `data/` run `mv my-olx.db mercatus.db`, and the same for `my-olx.db-wal` and `my-olx.db-shm` if they are
   there (`sudo` if the files' owner is the container's mapped user). Then deploy as usual: `node cli.ts piataro deploy`
   from vps-deploy.

9. Brief 29 pins the image's node base: it ships with the next `node cli.ts piataro server`, after step 8.
10. Brief 30 (the colour-mode key) ships with the web deploy, `node cli.ts piataro deploy`; no server restart. On the first load Mercatus takes the mode last picked in any app, once.
11. Brief 35 (invoices and ANAF removed) changes the server: `node cli.ts piataro all` from vps-deploy, after step 8. The old invoice tables stay in the database, unused.
12. Brief 33 (the public screens' accessibility and dead controls) is web only: `node cli.ts piataro deploy` from
    vps-deploy, after step 8 (with brief 35's `all`, the web part ships anyway).
13. Brief 34 (the signed-in screens' accessibility and the walked flows) changes the API (orders name their listing):
    `node cli.ts piataro server`, then `node cli.ts piataro deploy` from vps-deploy, after step 8 (brief 35's `all` ships
    both).

[docs/deploy.md](../../docs/deploy.md) has the details and a password reset.
- Brief 45: the rest of the unslop pass, done 2026-12-11.
