# Corpus Log

Append-only. One entry per session event.
Format: `## [YYYY-MM-DD] type | description`

---

## [2026-05-28] init | Corpus created from wiki/ + docs/ migration

- Summary: Consolidated two separate wiki directories (`wiki/` and `docs/wiki/`) into a single `corpus/` with LLM-wiki pattern. Dropped stale Rust-era content (docs/wiki/ referenced Axum, sqlx, diesel — removed in Wave 5). Updated all pages for current Node.js + SQLite stack.
- Pages created: overview, business-rules, stack, carpathian-clear, listing, asset, user, product-ideas, gdpr-kits, social-media-templates, niche-packs, index, log, SCHEMA
- Pages dropped: all docs/wiki/architecture/ (Rust-era: why-axum, sqlx-over-diesel, four-layer-architecture, auth-jwt-argon2, cors-policy, testing-strategy, database-schema, infrastructure-wiring, openapi-documentation); all docs/wiki/features/ (Rust-era feature specs); docs/requirements-summary.md and docs/design-brief.md (physical-goods OLX-clone era)

## [2026-05-28] backfill | Todo directory created with feature backlog

- Summary: Created `corpus/todo/` with 15 feature files covering every add/update/remove needed based on codebase audit and market research
- Files created: fix-frontend-upload-flow, remove-physical-goods-remnants, categories-update, payment-processing, gdpr-cookie-consent, invoice-generator, cui-lookup, download-all-assets, search-improvements, seller-profile, listing-renewal-and-expiry-ui, email-notifications, password-reset-ui, static-pages, listing-preview-before-publish
- Index updated with todo section

## [2026-05-28] ingest | Romanian digital marketplace market research

- Summary: Web research on Romanian digital product market, e-Factura standard, Joomla community, AI art demand, GDPR enforcement, social media landscape, and niche cultural products
- Pages created: product-ideas, gdpr-kits, social-media-templates, niche-packs
- Pages updated: overview (market position added), stack (SQLite migration reflected)

## [2026-05-29] implement | All 15 backlog todos shipped via parallel swarm

- Summary: Executed the orchestration plan in `corpus/orchestration/` — a 5-wave Sonnet subagent swarm, one git worktree/branch per todo, merged to `main`. Backend builds + 55 tests pass; all 19 migrations apply on a fresh DB; frontend builds; locale JSON valid. The only manual orchestrator work was deduping anticipated `merge=union` artifacts in `common.json` and a `copy-assets` build fix after the locations data file was deleted.
- Features delivered (waves): digital-pivot-cleanup (W0); search, notifications, cui-lookup, password-reset (W1); download-all, seller-profile, renewal-ui, gdpr (W2); static-pages, listing-preview, upload-fix (W3); invoicing then payment-processing (W4, sequential).
- Pages created: features/digital-pivot-cleanup, features/digital-asset-commerce, features/invoicing, features/search, features/notifications, features/accounts-and-profiles, features/listing-lifecycle, features/legal-and-compliance
- Pages updated: index (Todo backlog → Features + deferred follow-ups), entities/listing + entities/asset + entities/user (backlinks + stale-claim corrections), market/gdpr-kits (relink), SCHEMA (features/ layout, 12-category list)
- Todo files removed: all 15 (backlog now empty); deferred follow-ups recorded in index and the feature pages' Open questions

## [2026-10-16] docs | README and docs/ to the readme-docs standard

- Summary: Replaced the missing root README with a landing page (title PiațăRo, the name the UI shows; `my-olx` stays the code name) and added `docs/`: `README.md` (index), `getting-started.md`, `architecture.md`, and `images/` with four screenshots, `shots.md`, `demo-previews.html` (generated preview pictures) and `demo-seed.mjs` (fixes the seeded listings' missing images, adds four listings and two reviews through the API).
- Found while running it, not fixed: `/adauga-anunt` never loads for a new listing (`useDraft` disabled query stays pending in React Query v5); "Anunțurile mele" calls `GET /me/listings`, which the API lacks; `npm run dev` needs `npm run build` first on a fresh clone; nothing reads `backend/.env`; `backend/app/data/` is not gitignored; the migrations insert demo accounts with a known password into every database; no SMTP is wired, so emails only reach the log; paid files sit inside the folder served at `/uploads/`; the safety tip on listing pages is physical-goods copy; CLAUDE.md names React Router and `backend/data`, and `backend/app/CONTRACT.md` is the pre-pivot API.

## [2026-10-31] maintenance | README checked; routing.md added; the corpus-flow layout filed as a todo

- Summary: A README refresh pass with the readme-docs standard. The README and its four images still match the code: the only commits since 2026-10-16 are security updates. Added `corpus/routing.md`, the file the orchestrate skill reads. Moving the whole corpus to corpus-flow's layout would move every page and its links, so it is [a todo](briefs/done/01-corpus-flow-layout.md) for the owner instead.
- Found while running it: `npm run build` in `backend/` failed since the 2026-10-23 security updates, on `core/src/email/email.test.ts` line 118. The newer nodemailer types pick `sendMail`'s callback overload, whose return is `void`, so the mock's `{ messageId }` no longer typechecks. The mock now casts its value; the email tests pass (9 of 9).
- Checked: `npm install` and `npm run build` in `backend/`, the API on port 8080, and `npm install` and `npm run dev` in `frontend/` on port 5173.


## [2026-11-03] grill | PiațăRo becomes a deployed demo

- Summary: the owner settled what this project is for now, before any brief is written.
  - **Goal:** a working demo, deployed, with fake payments. The live ANAF verification is dropped (the
    offline e-Factura generator stays as shipped).
  - **Access:** only the owner signs in, and the public browses listings read-only. Sign-up is closed.
    The owner signs in either with the app's own login (the account is created by a command at deploy,
    password from vps-deploy's secrets) or through Ward (linked to that account by email).
  - **Stripe:** the provider and its webhook are removed; only the fake provider remains.
  - **Payouts:** a fake ledger with a 2.5% platform fee per sale, recorded on the order. A payout
    request settles at once, marked simulated.
  - **Address:** `<domain>/piataro`, with the API at `/piataro-api`.
  - **Demo content:** the first deploy seeds the sample listings under seller profiles that can't sign
    in, and samples never expire. The owner's own listings keep the 30-day rule.
  - **Corpus:** it moves to the corpus-flow layout first, and the work lands as numbered briefs.
- Also in scope:
  - the 2026-10-16 findings: the add-listing page, `GET /me/listings`, the seeded demo accounts, paid
    files under `/uploads/`, the 500 on a bad token, the stale CLAUDE.md and CONTRACT.md, the
    physical-goods safety tip;
  - the vps-deploy stack.
- Calls made without asking: no SMTP (email stays in the log, and only the owner signs in); Ward links by
  email.

## [2026-11-03] done | Brief 01 — the corpus is in corpus-flow's layout

[Brief 01](briefs/done/01-corpus-flow-layout.md):
- The pages are now a flat `wiki/` with `summary:` + `updated:` frontmatter and plain relative links
  (no `[[wikilinks]]`).
- The rest of the layout: `index.md` generated by the new `lint.sh`, `todos/`, `briefs/`, and
  `corpus/CLAUDE.md` in place of `SCHEMA.md`.
- New spine pages from the grill: [decisions](wiki/decisions.md), [status](wiki/status.md),
  [glossary](wiki/glossary.md), [open-questions](wiki/open-questions.md).
- `niche-packs` split in two to fit the page cap. Links in the root CLAUDE.md, README and `docs/`
  re-pointed.
- The four todos became briefs 04 and 06 or were dropped (live ANAF).

Entries above this one link to the old `pages/` and `todo/` paths and are left as written.

## [2026-11-03] todo | Briefs 02-09 filed for the demo

The demo's work as eight briefs, from the 2026-11-03 grill ([decisions](wiki/decisions.md)):
- [02](briefs/done/02-fix-the-broken-flows.md): fix the broken flows and the stale docs.
- [03](briefs/done/03-security-before-going-public.md): the seeds out of the migrations, and paid files
  off the public path.
- [04](briefs/done/04-remove-stripe.md): remove Stripe.
- [05](briefs/done/05-owner-only-sign-in-and-ward.md): owner-only sign-in, plus Ward.
- [06](briefs/done/06-fake-payout-ledger.md): the fake payout ledger at 2.5%.
- [07](briefs/done/07-sample-listings.md): sample listings that never expire.
- [08](briefs/done/08-base-path.md): the `/piataro` base path.
- [09](briefs/done/09-deploy-stack.md): the container and the vps-deploy stack.

## [2026-11-03] done | Brief 02 — the add-listing flow works again

[Brief 02](briefs/done/02-fix-the-broken-flows.md), `6d87ef4`. Creating a listing had two faults
stacked: the wizard waited forever on a disabled query, and the API refused the empty draft the wizard
creates. Also fixed: `GET /me/listings`, 401 instead of 500 on a bad token, the digital-goods safety tip,
`.env` loading, the stale CLAUDE.md, and `CONTRACT.md` is removed. A listing was published end to end in
the browser. The frontend lint's 9 older errors are unchanged.

## [2026-11-03] done | Brief 03 — no known-password accounts, paid files private

[Brief 03](briefs/done/03-security-before-going-public.md), `05572b5`. The demo accounts and listings
are no longer migrations: `npm run seed:dev` creates them in development only, and a new database is
empty. Files for sale moved from the public uploads folder to `ASSETS_DIR`, served only through the
download routes. The server's assembly is `createServer()`, and tests start it with `test-app.ts`.

## [2026-11-03] done | Brief 04 — Stripe removed; payments are simulated

[Brief 04](briefs/done/04-remove-stripe.md), `2b40a95`. The fake provider is the only one, and the
buyer marks their own order paid. The payment webhook went with Stripe: with the fake provider it
let anyone mark any order paid. The Buy button says the payment is simulated.

## [2026-11-03] done | Brief 05 — owner-only sign-in, and Ward linked by subject

[Brief 05](briefs/done/05-owner-only-sign-in-and-ward.md), `e058ff3`. Sign-up and the email reset are
gone, and `npm run create-owner` makes the one account. Sign in with Ward uses the vendored ward-auth
client. The decision changed on the way: Ward's token has no email, so the owner links Ward from
Settings and Ward finds the user by subject ([decisions](wiki/decisions.md) → *Two ways in*). A real
Ward round trip waits for the deploy.

## [2026-11-03] done | Brief 06 — the simulated payout ledger at 2.5%

[Brief 06](briefs/done/06-fake-payout-ledger.md), `4a9a4d8`. Paid orders record a 2.5% fee and the
seller's net, older ones backfilled; payouts settle at once, simulated. The dashboard had never loaded
(it called `/me/stats`, not `/users/me/stats`); it does now, with a Câștiguri section. A sweep of the
frontend's API paths against the routes found nothing else in use.

## [2026-11-03] done | Brief 07 — sample listings that never expire

[Brief 07](briefs/done/07-sample-listings.md), `5d87199`. `npm run seed:samples` adds nine sample
listings under three sellers who cannot sign in, with previews and demo ZIPs. They never expire (a
flag and an expiry at the end of time) and get no reminders. The deploy runs it once.

## [2026-11-03] done | Brief 08 — the app at /piataro, the API at /piataro-api

[Brief 08](briefs/done/08-base-path.md), `f5f23e9`. `PIATARO_BASE` sets the Vite base, the router's
basepath and the translations' path, and one `apiUrl()` helper replaces the scattered API defaults. A
build under `/piataro/` behind a local Caddy stand-in served pages, images, sign-in and downloads.

## [2026-11-03] done | Brief 09 — the container and the deploy stack

[Brief 09](briefs/done/09-deploy-stack.md), `fdca5b4` and vps-deploy's `ba089e6`. The API runs from
`infrastructure/` on loopback 8807, with its data in `/data`. vps-deploy's `piataro` stack builds the
frontend under `/piataro/`, seeds the samples, and creates the owner's account when it is missing,
with the password over ssh stdin. Checked with a local container behind the Caddy stand-in and a dry
run of the stack. Not deployed; the owner's steps are in [status.md](wiki/status.md).

## [2026-11-04] decision | The real-launch questions are dropped

In an estate-wide grill the owner dropped the questions the demo decision had parked (a payment
processor, real payouts, a premium seller tier, a name free of "olx"). [open-questions.md](wiki/open-questions.md)
is empty and the overview no longer points at them.

## [2026-11-10] todo | Briefs 11-13 revised to the grilling's answers; redesign brief 14 added

Revised briefs 11-13 for the owner's answers and technical calls of 2026-11-10. Brief 11:
`house-style` is vendored (Q6, no change to the Dockerfile), width 120 with its measured cost
(Q8, Q51), the backend's TypeScript 5.7.3 is bumped to 6.0.3 before `erasableSyntaxOnly` (Q11),
`!` is an error in source with its 66 sites fixed in step 5 and a warning in tests (Q47),
components use named exports (Q49). Brief 12: the folder-per-wrapper layout stays (Q59), the
third-party `sonner` toasts move to Base UI `Toast` behind the same call shape, the two native
`<select>`s stay native on phones (Q16), the theme control is a `RadioGroup` (Q41, Q57),
form dialogs set `disablePointerDismissal` (Q58), and the phone menu note records Q40. Brief 13:
Q23-Q25, Q43, Q52, Q53, Q55 and Q56 are marked decided; the handler passes Fastify's own 4xx
through; validation before authorisation is accepted and its one visible change (a malformed body
with no session answers 422, not 401) is named. Added brief 14, a redesign with Hallmark on the
estate board (Q39).

## [2026-11-10] done | Brief 10 — Base UI 1.9.0

`@base-ui/react` 1.4.1 to 1.9.0, pinned exactly in `frontend/` (c4dd42c). Typecheck, lint (28, unchanged) and build pass; the renamed OTPField and `sanitizeValue` are not used. Not done: release-notes read and the browser check. Needs a deploy; run `npm install` in `frontend/` after pulling.

## [2026-11-11] done | Brief 11 — the house style and the quality harness

Adopted `house-style` 1.1.0 (vendored at the root, pins in the root `package.json`). Re-measured on the real
tree: Prettier at 120 changed 238 files (3,494 lines added, 5,012 removed); the backend's `noUnusedLocals`
24, `noImplicitOverride` 1 and parameter properties 9 matched, as did the frontend's one
`noUncheckedIndexedAccess` error. Typed lint before the fixes, frontend / backend: `no-floating-promises`
30 / 0, `no-misused-promises` 49 / 0, `await-thenable` 0 / 0, `switch-exhaustiveness-check` 0 / 0,
`no-unnecessary-type-assertion` 11 / 37 (30 in source), `no-non-null-assertion` 8 / 78 (58 in source),
`no-explicit-any` 5 / 65, `no-console` 4 / 10 (outside the CLIs), `no-default-export` 4 / 0,
`n/no-process-env` n/a / 21 in source. The three rules over 20, characterised: `no-floating-promises` is
`invalidateQueries` and event wrappers called without `void` (fixed with `void`, no bug found);
`no-misused-promises` is async handlers on `onClick`, `onSubmit` and `onRetry` (held as a warning);
`no-explicit-any` in the backend is untyped rows and bodies in the route modules, 25 of them in
`users.ts` (held as a warning). No `React.lazy` page needs a default export once the lazy line maps the name.
Lint time, `projectService`, cold: 9.7 s backend, 14.9 s frontend. After: 0 errors in both projects;
warnings: backend `no-explicit-any` 63 in source and 1 in tests, `no-non-null-assertion` 19 in tests,
`n/no-process-env` 11, `no-console` 6; frontend `no-misused-promises` 49, `exhaustive-deps` 4,
`incompatible-library` 4. knip is clean after dated exceptions for 12 unused frontend files and two
dependencies. dependency-cruiser: 0 violations. `check-base-ui` 2 errors and 1 warning, and
`check-structure` 116 errors and 5 warnings, both `--warn-only`. `check:fast` takes about 20 s for both
projects with one file changed, and `check` about a minute. Outcome note in
[brief 11](briefs/done/11-the-house-style-harness.md).

## [2026-11-12] done | Brief 12 — Base UI by the conventions, and a theme switch

Every interactive widget is on Base UI 1.9.0 behind a wrapper in `frontend/src/core/components/ui/`: `Modal` on
`Dialog` (Esc guard, focus on the first field, outside clicks off for its two form callers), `ConfirmDialog`
(one close path, held while `loading`), `Dropdown` and `Tooltip` (the caller's element through `render`),
`Switch`, `Checkbox`, `RadioGroup` (filters, star rating, theme), `Accordion`, and a `Toast` behind the old
`toast.*` call shape (`sonner` removed; the `alert()` in `PasswordSection` is a success toast). The two native
`<select>`s stay native (Q16). The 23 white and black classes, the rating yellow, the 13 `rgba(` shadows, the
raw z values and the 47 inline font families moved to role tokens and utilities; the icon-font rule stays
unlayered, with its comment. A Light / Dark / System switch sits in the footer (`data-theme` on `<html>`, a
first visit light, kept in `localStorage`). `check-base-ui` went from 2 errors and 1 warning to 0 and runs
strict. Outcome note, counts and deviations in [brief 12](briefs/done/12-base-ui-by-the-conventions.md).


## [2026-11-12] done | Brief 13 — The server in the house code structure

The backend follows the `code-structure` skill. zod 3.24.1 → 4.6.7. `app/src/config.ts` is the one reader of
the environment (`JWT_SECRET` required, in a container too); `server.ts` listens with close-with-grace,
`connectionTimeout` 10 s, `keepAliveTimeout` 125 s and no whole-request timeout (the 500 MB uploads);
`app.ts` builds. `core` is `plugins/` (errors, http, auth, each a `fastify-plugin`), `lib/` and `db/`; the app
is `features/<name>/`, with the stores several features share in `db/`. Every JSON route declares zod schemas
with a response schema through `@fastify/type-provider-zod` 1.0.3; two file streams, the invoice PDF and XML
and the two Ward redirects declare inputs only. `check-structure` went from 116 errors to 0 and runs strict.
**Before and after:** 927 replies captured through `inject()` on a seeded database, signed out and as three
users. Every success body is byte-identical, so no field was dropped (no leak found). Status changes: 77
cells 401 → 422 and 15 cells 403 → 422 on invalid input (validation before `authenticate`, decision 12), and
Fastify's own 4xx keep their status (bad JSON, an empty JSON body, 415, 413 and a JSON post to an upload route
answered 500). Error text: zod 4's wording; orders, bundles, invoices and reviews send the first issue's
message instead of zod's issue list as JSON; an unknown route answers `{ error: "not found" }`. Tests 160 → 187.
Outcome note, the access matrix and the deviations in
[brief 13](briefs/done/13-the-server-in-the-code-structure.md).

## [2026-11-13] approved | Brief 14 — the redesign direction

The owner approved the redesign direction "The filter band" for PiațăRo on the estate redesign board, with every
question on the board standing as proposed: the reopened Carpathian Clear identity, the phone bottom bar instead of
a Drawer, and the direction itself. The build follows in this brief.

## [2026-11-13] done | Brief 14 — The filter band redesign

Built the approved redesign: the new tokens and one self-hosted face, a navy shell with a phone bottom bar, the
category and search screens as a raised filter band (a `Filtre` sheet on phones that applies its picks together),
home, detail, and every undrawn screen on the same patterns. The Carpathian Clear identity, the phone navigation and
the apply-at-once filters changed ([decisions.md](wiki/decisions.md), [carpathian-clear.md](wiki/carpathian-clear.md)).
Contrast is tested over both themes and Playwright covers focus rings, reduced motion, 390 px overflow and the theme.
`Mai multe filtre` is not built until a category has a fourth facet. Outcome note, measurements and the comp
comparison in [brief 14](briefs/done/14-a-redesign-with-hallmark-on-the-estate-board.md).

## 2026-11-13: brief 15 done (replies that say less)
The conversation summary stops sending the other party's email and phone, the asset upload its storage key; the avatar URL gets /uploads/; the summary's flags are booleans. Todo replies-that-say-too-much promoted and built. Ready for deploy.

## 2026-11-13: brief 16 done (the password form, the dead files)
The change-password form is on the account settings page, with Romanian errors and a 12-character floor for the new password; the other eleven never-wired frontend files are deleted and knip's frontend ignore list is gone. Todo the-change-password-form-is-not-wired promoted and built. Ready for deploy (phase `all`).

## 2026-11-13: brief 17 done (the house-style warnings)
`no-misused-promises`, `no-explicit-any` and `no-console` are errors again and their warning blocks are gone; the hook warnings are fixed; `AppContext` carries a logger. Left: 19 non-null assertions in backend tests and knip's three dependency exceptions. Todo house-style-warnings promoted and built. Ready for deploy (phase `all`).

## 2026-11-13: brief 18 done (backend/core folded into backend/app)
`plugins/`, `lib/` and `db/` from the old core package now sit beside `features/` in `backend/app/src`; one package, one `tsc -b`, a Dockerfile without the core stage. No behaviour change, same 193 + 107 tests. Todo fold-backend-core-into-backend-app promoted and built. Ready for deploy (phase `all` with briefs 10 to 17); the docker build is the owner's step.

## 2026-11-19: brief 19 done (linking Ward asks for the password)
The Ward link ticket now takes the local password (`current_password`: 422 when missing, 403 when wrong, no ticket), and the Settings section asks for it in place with Romanian messages. New todo password-checks-have-no-attempt-limit. Ready for deploy (phase `all`).

## 2026-11-19: brief 20 done (wrong password tries are limited)
Sign-in, the password change and the Ward link ticket share one in-memory limiter: 10 wrong tries in 15 minutes per address, 20 in an hour per account; past either, even the right password gets 429 with `Retry-After`, and the three forms say "Prea multe încercări. Încearcă din nou peste N minute." Todo password-checks-have-no-attempt-limit promoted and built. Ready for deploy (phase `all`).

## 2026-11-19: brief 20 follow-up (a burst could outrun the limit)
The three routes checked the limiter, awaited argon2, then counted, so tries sent at once all passed the check first. `AttemptLimiter.begin` now checks and counts in one step before the password check; the route settles the handle (`succeed()` clears the address and gives back the account try, `failed()` keeps both). Tests send bursts of 15 and 30 at once on each route; the "unknown email" and "forgets idle keys" tests can now fail. Still Ready for deploy (phase `all`).

## 2026-11-20: briefs 21-26 written (a Roman rebrand)
The owner asked for an alternative look "in the style of the Roman empire". It was sketched on the estate redesign board under PiațăRo, in the row "Alternative: a Roman rebrand", as an identity card plus Home, Category and Listing detail at 1280 light and 390 dark. It kept The filter band's layout and copy, under the working name Mercatus. Two design-critic rounds against the approved screens tuned it. The owner liked the first sketch and asked for it to be refined and briefed. The rendered comps are in `design/roman-rebrand/`. Briefs: 21 tokens and type, 22 the shell, 23 Home, 24 category and search, 25 detail, the undrawn screens and the design documents, 26 the rename (only if the owner picks Mercatus). Nothing is built; 21 starts with the owner's approval of the refined row.

## [2026-11-20] maintenance | The board's design copies move into the repo

The estate redesign board is a private canvas. `design/estate-redesign/` now holds a copy of PiațăRo's page for the approved redesign, "The filter band" (brief 14): directions, rulings, critique, token hand-off, the board's notes, the owner's decisions, the twins and their renders, and today's shots. The Roman rebrand row's notes, critique and renders now sit beside its comps in `design/roman-rebrand/`, and brief 21 points to them, so briefs 21-26 run without the board.

## [2026-11-21] decision | The owner approves the Roman rebrand row and picks Mercatus

In a session on 2026-11-21 the owner approved the refined "Alternative: a Roman rebrand" row as drawn, so brief 21
starts, and picked the name Mercatus, so brief 26 runs. Recorded in `design/roman-rebrand/board-notes.md` and
[decisions.md](wiki/decisions.md).

## [2026-11-21] done | Brief 21 — the Roman identity's tokens and type

Cinzel and Alegreya Sans self-hosted (only their latin and latin-ext subsets), Schibsted Grotesk gone; both comp
blocks mapped onto the role names, with `action-fill` (and its on and hover roles), `gold`, `gold-ink` and `niche`
new; lining figures and a 0.5 size adjust at the root; 6px radii and porphyry shadows; Button's filled action and the
verified Badge. Contrast holds over both themes (text min 5.37 light, 4.85 dark) and a new spec checks the faces,
the diacritics and the figures. Screens keep brief 14's layout until briefs 22-25. New page
[roman-identity.md](wiki/roman-identity.md); [carpathian-clear.md](wiki/carpathian-clear.md) is history. Outcome
note in [brief 21](briefs/done/21-the-roman-identity-tokens-and-type.md).

## [2026-11-21] done | Brief 22 — the Roman shell

The laurel wordmark in Cinzel capitals (gold on the porphyry bar, ink in the footer and the auth pages), the Greek-key
frieze under the bar and over the footer, the gold current-place underline and gold focus rings on the bar, and the
footer's year as MMXXVI with "2026" for screen readers. The name lives in one constant, `BRAND`, for brief 26. A new
spec covers the ornament, the rings and the bar at 360. Outcome note in [brief 22](briefs/done/22-the-roman-shell.md).

## [2026-11-21] done | Brief 23 — Home as an inscription

The search sits in a marble tabula ansata on the tufa band between two fluted gold columns, under a one-line Cinzel
title; the category tiles have arched niches, the section heads are Cinzel over a gold rule, card prices are bronze
with a smaller RON, every card carries the verified chip, and the sell band is porphyry with a gold ring and the
wreath. Brief 14's first screens hold at 1280 × 800 and 390 × 844, measured by a new spec. Outcome note in
[brief 23](briefs/done/23-home-as-an-inscription.md).

## [2026-11-21] done | Brief 24 — category and search in the Roman identity

The filter band gets a gold rule and a Cinzel title that wraps balanced and is never cut ("Documente & Template-uri
Legale" whole at 360); a query title stays in Alegreya Sans. Red is only the selected state, the slider and the
phone's Filtre; the count badge became a tint. The list view takes the bronze price and the verified chip. The
result count now follows Romanian plurals ("2 anunțuri", "20 de anunțuri"). Outcome note in
[brief 24](briefs/done/24-category-and-search-in-the-roman-identity.md).

## [2026-11-21] done | Brief 25 — listing detail and every other screen in the Roman identity

Listing detail as drawn (Cinzel section titles over a gold rule, the bronze price, Descarcă Asset the one red fill, the
verified seller chip), and the identity's rules on every other screen in seven group commits: Cinzel fixed titles, one
red fill per screen on `action-fill`, selected states as tints, no decorative red, tabular figures. A new spec checks
the 25 screens at two widths in both themes. The design documents name the Roman identity:
`design/design-system/roman-identity.json`, `design/README.md`, the root `CLAUDE.md` and `README.md`;
[roman-identity.md](wiki/roman-identity.md) is finished from the code. Outcome note in
[brief 25](briefs/done/25-detail-and-the-undrawn-screens-in-the-roman-identity.md).

## [2026-11-21] done | Brief 26 — the product is called Mercatus

The visible name is Mercatus: the wordmark MERCATVS ("Mercatus, acasă"), the tab title, the footer, the sign-in card,
the legal pages' operator, the Ward messages and the sample files' text, all from or beside the one `BRAND` constant;
the README (with its five images retaken), the CLAUDE files and the docs say it too. The paths, packages, stack and
container keep `piataro` and `my-olx`. [decisions.md](wiki/decisions.md) records the rename and
[glossary.md](wiki/glossary.md) the name. Owner steps: Ward's display name, and deleting the seeded sample ZIPs so
the deploy rewrites them. New todo: the legal pages still show the code name my-olx. With this, briefs 21-26 are done.
Outcome note in [brief 26](briefs/done/26-rename-the-product-to-mercatus.md).

## [2026-11-23] done | Brief 27 — the code name my-olx is retired

The owner asked for every my-olx to take the new name. The package is `@mercatus/app` (the backend project
`mercatus-backend`, its lockfile names only), the database file `mercatus.db` in the config default, `.env.example`,
the Dockerfile and the compose file, and Mercatus stands in the legal pages, both locales' about title and the
new-message email. The contact addresses are `@mercatus.example`, with a line on Contact saying they are examples:
`mercatus.ro` is someone else's live mail domain. The CLAUDE files, README, docs and wiki say the code uses the name
too; history keeps my-olx. [decisions.md](wiki/decisions.md) records it. Owner step: move the box's `my-olx.db` to
`mercatus.db` before the deploy. Closes the todo the-legal-pages-show-the-code-name. Outcome note in
[brief 27](briefs/done/27-retire-the-code-name-my-olx.md).

## [2026-11-23] brief | Brief 28 — the terms cite the right consumer law

Filed from the romania-law research (just-a-bot's corpus, `corpus/wiki/research-romania-law.md` there). Termeni
section 4 cites GEO 141/2021 for the 14-day withdrawal right, which is OUG 34/2014 art. 9, and lists two of the
three conditions of the digital-content exception (art. 16 alin. (1) lit. m)). Section 8 links the EU ODR
platform, closed from 2025-07-20 by Regulamentul (UE) 2024/3228. See [the brief](briefs/done/28-the-terms-cite-the-right-consumer-law.md).

## [2026-11-24] done | Brief 28 — the terms cite the right consumer law

Termeni section 4 now cites OUG nr. 34/2014 art. 9 alin. (1) for the 14 days and art. 16 alin. (1) lit. m) for the
digital-content exception, with all three conditions; GEO 141/2021 is gone. Section 8's SAL item links ANPC's SAL
platform and the closed EU ODR link is gone. New `e2e/legal-citations.spec.ts`. See
[the brief](briefs/done/28-the-terms-cite-the-right-consumer-law.md).

## [2026-11-24] brief | Brief 29 from the infra review of 2026-11-24

Filed from the estate's infra review: the image's three `FROM` lines are pinned to `node:24.22.1-alpine`, the
estate's one base. Ships with `node cli.ts piataro server`.

The same review asked whether the expiry reminders need work before the API may sleep (the owner agreed on
2026-11-24 that it may). They don't: the job runs 10 s after every start and then every 6 hours
(`features/reminders/service.ts`), and it picks what is due from the `reminder_*_sent_at` columns, so a start
after a sleep catches up. `app.ts` builds the mail with `createEmailService({})`, which has no host and only logs
(`lib/email.ts`), so a reminder sent late or twice is a log line, and no wake timer is needed. No brief filed for
it.

## [2026-11-24] brief | 29 The image's node base is pinned

Built. The three `FROM` lines are `node:24.22.1-alpine`. The image (222 MB) turned healthy on scratch data.
Ready for deploy: `node cli.ts piataro server`. See [briefs/done/29-the-images-node-base-is-pinned.md](briefs/done/29-the-images-node-base-is-pinned.md).

## [2026-11-25] todo | Brief 30: the colour mode is kept under Mercatus's own key

Filed from the owner's report that the colour-mode picker acts across apps. Mercatus and six other apps on the shared
domain keep the choice under the bare `theme` key; it moves to `piataro.theme`, carrying the old value over once.
Ships with `node cli.ts piataro deploy`.

## [2026-11-26] brief | 30 The colour mode is kept under Mercatus's own key

Built. The boot script and the store use `piataro.theme` and read the bare `theme` once to carry an old choice over,
never writing or deleting it; unit tests for the store, the e2e fixture seeds the new key, and a Chromium walk showed
the page staying dark after another app set the bare key to light. brief-board was not updated because it was not
available in this session. Ready for deploy: `node cli.ts piataro deploy`. See
[briefs/done/30-the-colour-mode-is-kept-under-its-own-key.md](briefs/done/30-the-colour-mode-is-kept-under-its-own-key.md).

## [2026-12-01] brief | Task 31: Find the AI tells in Mercatus's UI text

Filed from the owner's ask of 2026-12-01 to unslop the UIs, one research brief per project with an interface. It reads the UI text against the unslop skill's patterns, presents the findings in `wiki/ui-text.md`, and puts the proposed changes in a todo for the owner's go. No code changes. See [briefs/done/31-find-the-ai-tells-in-the-ui-text.md](briefs/done/31-find-the-ai-tells-in-the-ui-text.md).

## [2026-12-01] brief | Task 31 widened to the look

The owner asked for the look as well as the words. The brief now also runs impeccable's detector over the UI source and reads the main screens against its product slop test; a change to an approved look is an Owner call. Its output moves to `wiki/ai-tells.md` and `todos/unslop-the-ui.md`. See [briefs/done/31-find-the-ai-tells-in-the-ui-text.md](briefs/done/31-find-the-ai-tells-in-the-ui-text.md).

## [2026-12-01] brief | Task 31 done: the AI tells in Mercatus's text and look

Research only. `wiki/ai-tells.md` presents what an unslop pass would change: 99 word findings (74 Change, 7 Owner, 18
Keep) and, for the look, 2 detector hits (both Keep) and 20 judged findings (9 Change, 2 Owner, 9 Keep). The Change
rows are in `todos/unslop-the-ui.md`, which waits for the owner's go. The words cluster in Romanian title case and in
success and cheer padding; the look drifts only on the undrawn screens (Settings, Dashboard, Contact, About) and in
the emails, which still use the retired blue. Nothing outside `corpus/` changed.

## [2026-12-02] todo | Briefs 32 to 34: a richer dev seed, accessibility and function

Filed from the owner's ask of 2026-12-02. 32: the dev seed (`seed:dev`, never the live database) gets thirteen categories of listings, sellers, generated pictures, orders, reviews and messages. 33 and 34: an axe spec and a keyboard and function walk over the public screens and then the signed-in ones, with the dead controls wired or removed. The "remove our services" ask is not filed: no screen says services, so it waits on a question to the owner (draft in the run folder). Nothing built. See [briefs/todo](briefs/todo/).

## [2026-12-02] brief | Task 35: the invoice generator and the About page's pitch go

The owner asked to "remove our services and keep only the good selling part". No screen says services, so the
controller asked; the owner named the invoice generator (with its ANAF lookup) and the About page's "Ce vindem" and
"De ce Mercatus?" sections. [Task 35](briefs/done/35-mercatus-drops-the-invoice-generator-and-the-about-pages-pitch.md)
removes the code and every link, keeps the migrations and the live tables, and runs before tasks 33 and 34, which now
depend on it.

## [2026-12-02] done | Task 35: the invoice generator and the About page's pitch are removed

Frontend module, API features (invoices, anaf), locale strings, e2e screen entry, docs and wiki updated; the About page
lost its two pitch sections. Migrations and live tables untouched. Ready for deploy with `node cli.ts piataro all`
(after the database rename, status.md step 8).

## 2026-12-02: brief 32, a richer dev seed

`seed:dev` now adds six accounts, 41 more listings, generated pictures, orders, reviews, messages, favorites and a bundle (dev only; `seed-dev*` is deleted from the image). `PIATARO_E2E_PASSWORD` sets the dev password. The favorites page and the orders list titles have frontend faults, noted in the brief for 33 and 34.

## [2026-12-02] done | Task 33: the public screens pass axe, work by keyboard and lose their dead controls

`e2e/a11y.spec.ts` (`@axe-core/playwright` 4.14.1) runs axe over the 15 public screens at 1280 and 390, light and dark,
and checks the skip link, the footer's order and names, Esc on the cookie banner and the sign-in form's errors; 69 tests
pass. The first run's 12 failures were in-text links on the legal pages marked by colour only. Wired: how it works (to
Help's posting section), share (copies the address, or the system sheet), email and report (mail to support); removed:
notifications. The keyboard and function walks found three real faults, fixed: the home search left for the results on
the first key, a seller's profile listed nothing, and a wrong password reloaded the sign-in page instead of saying so.
`overflow-390` still fails on the dashboard (brief 34's module), as it did before this brief. Four todos filed. The
first builder's session ended before it committed; a second one re-ran the checks and committed. Ready for deploy with
`node cli.ts piataro deploy`.

## [2026-12-02] done | Task 34: the signed-in screens pass axe, and every flow behind the sign-in works

`e2e/a11y.spec.ts` now also runs axe over the 12 signed-in screens at 1280 and 390, light and dark; 117 tests pass. The
first run's only failure was the create wizard's stepper scrolling sideways at 390. The eight flows (sell, buy, talk,
review, earn, keep, settings, sign out and back) were walked at both widths on a fresh scratch seed and work: a bought
file downloads as a valid ZIP, an order, a review and a ledger line with the 2.5 percent fee appear. The walks found
and fixed Favorites listing nothing, Orders showing ids (the API now names each order's listing), edits reported as
failed, the contact dialog opening nothing, another buyer's review shown as yours, an unread mark that stayed, wizard
step jumps and the lost way back after sign in; the dashboard no longer overflows at 390. Keyboard and screen-reader
checks were scripted. Six todos filed. Ready for deploy with `node cli.ts piataro server`, then
`node cli.ts piataro deploy` (after the database rename, status.md step 8).

## [2026-12-09] done | Task 36: a stale token stays quiet, and addresses carry plain numbers

Promoted from two todos. A stale token in storage no longer sends Home or a listing to sign in: the load-time
`/users/me` call answers its own 401 and clears the token, and `RequireSignIn` still sends the signed-in routes to sign
in. The 401 handler stays put on the sign-in pages, and the way back after sign in is kept only for a path inside the
app (`safeNextPath` in `frontend/src/core/lib/sign-in.ts`). The router has its own search reader and writer: page 2 reads
`?pagina=2`, values come back as text so the seed's 32-digit order id stays whole, and old quoted addresses still open.
10 of the 17 new unit tests failed on the old code first; the e2e ran on a scratch stack without docker (16 passed, plus
the two sign-in tests). Ready for deploy with `node cli.ts piataro deploy`.

## [2026-12-09] done | Task 37: only published listings count toward the weekly limit, and the sign-in check ignores case

Promoted from a todo. The weekly limit now counts the user's listings published in the last 7 days, without the one
being published, so a seller publishes 5 a week and abandoned drafts use up nothing. Nothing stored the publish time, so
`listings.published_at` was added (set on create-as-live and on first activation, backfilled from `created_at` for
active rows). `isSignInPath` compares case-insensitively. Ready for deploy with `node cli.ts piataro all`.

## [2026-12-09] done | Task 38: the cookie banner keeps focus in the page, and the user menu lists Comenzile mele

Promoted from two todos. The banner now comes right after the skip link in the Tab order and gives focus back on close
(to where it came from, else `main`); the account menu lists Comenzile mele. Ready for deploy with
`node cli.ts piataro deploy`.

## [2026-12-09] done | Task 39: deleting a sold listing hides it, and activating a draft checks what publishing checks

Promoted from a todo, with the owner's call to hide. A listing with any order is now hidden on delete
(`listings.deleted_at`, inactive) instead of removed, so the buyer keeps the order and the files and the seller keeps
the sale and the balance; every other read and write answers as if it didn't exist, and Comenzile mele lists a hidden
listing's files with a download button each. Activate on a never-published draft runs the publish checks. Ready for
deploy with `node cli.ts piataro all`.

## [2026-12-09] done | Task 40: public reads show only published listings, and the hidden listing's loose ends

Promoted from the todo brief 39 left. A stranger now lists only active, unexpired listings of a seller; the stats' weekly count uses the publish rule; a bundle-only child hides on delete; hidden listings leave favourites, plain-text their conversation and send no download email. The listing page's download button (it saved `undefined.html`) saves the file. Ready for deploy with `node cli.ts piataro all`.

## [2026-12-09] done | Task 41: the help page answers only what the demo does

Promoted from the todo about Ajutor's promises. Four questions about features the demo lacks (sign-up, password reset, payment methods, malware refund) are gone; the download answer points at Comenzile mele in the account menu. `e2e/help.spec.ts` covers it. Ready for deploy with `node cli.ts piataro deploy`.

## [2026-12-11] done | Task 42: drop the two unused dependencies and their knip ignores

Promoted from the lowered-rules todo. `pino` (backend) and `@tanstack/router-devtools` (frontend) were never imported; both are uninstalled and both knip configs are back to the house default. Lockfile diffs are removals only. Nothing ships differently, so no deploy.

## [2026-12-11] done | Task 43: pictures move earlier or later by button

Promoted from the todo about drag-only reordering. Each picture gets "Mută mai devreme" and "Mută mai târziu" buttons, the new place is announced and focus stays on the button; dragging is unchanged. `e2e/reorder-pictures.spec.ts` covers it. Ready for deploy with `node cli.ts piataro deploy`.

## [2026-12-11] done | Task 44: the listing page reads in the order it looks

Promoted from the out-of-order todo. The listing page's source is now gallery, pricing card with the `h1`, seller card, description group, reviews group; the old `contents` + `order` trick is gone and the desktop columns are independent floats, so Tab and screen readers follow the picture and nothing looks different. `e2e/listing-order.spec.ts` covers it. Ready for deploy with `node cli.ts piataro deploy`.

## 2026-12-11
- Brief 45 done: the rest of the unslop pass (words, look, emails); owner calls 1 and 9 left open, call 6 needs its own brief.
- Brief 46 done: Download is hidden on a listing the viewer cannot download (`can_download` on the detail response, one shared check with the download routes).

## [2026-12-11] brief | 47 close the public-reads leftovers

- Summary: bundle orders list their children's files, GET /listings drops `active`, stats reset date uses published_at via `weeklyWindow`, GET /listings/:id/download removed. Needs `piataro all`.

## [2026-12-11] brief | 49 the edit page changes the files

- Summary: the edit page gets a files section (the wizard's step); a replaced file reaches past buyers, whose order shows "Fișiere actualizate pe <date>" from a new `listings.files_updated_at` column (migration); the last file of an active listing cannot be deleted. Decision recorded. Needs `piataro all`.

## [2026-12-11] brief | 50 error text shown to the user is always Romanian

- Summary: the buy button and the review form show their Romanian locale line instead of the server's English error body (Owner call 6); `AssetUploadStep` already did.

## [2026-12-11] brief | 51 the Home claims and the reset-filters wording

- Summary: Home's three subtitles and the category page's lose the "mii", "oportunități" and "cea mai activă comunitate" claims; `Resetează filtrele` is the one wording (Owner calls 1 and 9).

## [2026-12-11] done | Task 48: dependency install scripts run only when approved

2e19017. house-style 1.7.0: `npm ci` fails on an install script `package.json` has not reviewed. `backend`: approved `better-sqlite3@11.7.0`; denied `argon2`, `esbuild`. `frontend`: no dependency has an install script, so no `allowScripts` list. root: no dependency has an install script, so no `allowScripts` list. See [the brief](briefs/done/48-house-style-1-7-0-install-scripts-run-only-when-approved.md).

## [2026-12-11] done | Task 50: error text is always Romanian

c5afc86. The buy button and the review form show their locale text whatever the server answers. See [the brief](briefs/done/50-error-text-shown-to-the-user-is-always-romanian.md).

## [2026-12-11] done | Task 51: the Home claims and the reset-filters wording

8be64a6. Home and the category page lose the "mii", "oportunități" and "cea mai activă" claims; `Resetează filtrele` everywhere. See [the brief](briefs/done/51-the-home-claims-and-the-reset-filters-wording.md).

## [2026-12-11] done | Task 49: the edit page changes the files

7543b71, cb4152c. A fourth section on the edit page, `listings.files_updated_at`, the order's line, and an active listing keeps its last file. See [the brief](briefs/done/49-the-edit-page-changes-the-files.md).

## [2026-12-12] maintenance | The lowered rules todo closes

Both knip exceptions went in brief 42. The compiler flags written out for the Docker build are a standing exception, recorded in [decisions.md](wiki/decisions.md).

## [2026-12-12] todo | Task 52 filed: security updates: Node 24.24.0, SQLite 13, zod and i18next

The owner asked for an audit of every dependency, not only npm's, with upgrades where there is a known fault, the end of support or a fix we need. Mercatus runs a Node two security releases old and a SQLite binding two major versions behind the other apps. [Task 52](briefs/done/52-security-updates-node-24-24-0-sqlite-13-zod-and-i18next.md) has the versions, the reasons and the checks. The new versions were only resolved in a copy of the lockfile; nothing was installed or changed here.

## [2026-12-12] todo | Task 53 filed: Node 26.15.0 and npm 11.21.3

The owner asked to move every repo to Node 26, and npm with it. [Task 53](briefs/done/53-node-26-15-0-and-npm-11-21-3-in-the-image-and-locally.md) has the files and the versions; it comes after Task 52. npm 11.21.3 comes with Node 26, and npm 12 waits for Node 27. A trial run in a container passed. No code or version changed here.

## [2026-12-14] done | Task 52: security updates built

House-style 1.9.0, `better-sqlite3` 13.2.0, `@fastify/static` 10.1.10, `zod` 4.6.7, `i18next` 26.7.2 and the image's Node 24.24.0. `npm audit` reports 0 in all three folders; `npm run check` passes (backend 234 tests, frontend 170). Ready for deploy together with Task 53. [Task 52](briefs/done/52-security-updates-node-24-24-0-sqlite-13-zod-and-i18next.md).

## [2026-12-14] done | Task 53: Node 26.15.0 and npm 11.21.3

`.nvmrc`, `engines` (node `>=26`, npm `>=11.21.3`), the image on `node:26.15.0-alpine` and `@types/node` 26.6.12 in both projects. The check passes on 26.15.0 with the same 234 backend and 170 frontend tests as Task 52. Ready for deploy with Task 52. [Task 53](briefs/done/53-node-26-15-0-and-npm-11-21-3-in-the-image-and-locally.md).

## [2026-12-15] todo | Task 54 filed: the image drops the build tools nothing compiles with

Promoted from the todo of 2026-12-14. A copy built without `python3 make g++` passed, answered its health check and ran all 29 migrations on an empty database. The brief also drops `better-sqlite3`'s seven foreign prebuilds (the image loads only a musl one) and the leftover source-build clean-up, and names Mercatus in the root `description` and the image label. [Task 54](briefs/done/54-the-image-drops-the-build-tools-nothing-compiles-with.md).

## [2026-12-15] done | Task 54: the image drops the build tools

Both `apk add python3 make g++` lines, the source-build clean-up and `better-sqlite3`'s foreign prebuilds (darwin, win32, glibc linux) are out of the Dockerfile; the root `description` and the image description label say Mercatus. `npm run check` passes with the same tests as Task 53 (backend 234, frontend 170). The image build and its checks are the controller's step. Ready for deploy, `piataro server`, whenever the stack next goes out. [Task 54](briefs/done/54-the-image-drops-the-build-tools-nothing-compiles-with.md).

## [2026-12-21] done | Task 55: Ward 1.3.0 in place of 0.4.0

The backend's vendored Ward library is 1.3.0; a sign-in cancelled at Ward shows "Autentificarea cu Ward a fost anulată." `npm run check` passes (backend 234 tests, frontend 172, two new for `wardErrorMessage`), both builds pass. Ready for deploy, `piataro all`. [Task 55](briefs/done/55-ward-1-3-0-in-place-of-0-4-0.md).

## [2026-12-21] done | Task 56: house-style 1.10.0, the vendored check and fast check

House-style 1.10.0 synced; `npm run check` and every `check:fast` call the vendored runner and fast check, and the repo's own `scripts/check.mjs` and `scripts/check-fast.mjs` are gone. The gate's steps and result are unchanged. Tooling only, nothing to deploy. [Task 56](briefs/done/56-house-style-1-10-0-the-vendored-check-and-fast-check.md).

## [2026-12-22] security | Vite 8.3.8

From 8.3.5. GHSA-p4f5-76q4-ffq7 (critical): a dev server reachable from the network could be made to run code. Only the dev server and the build use Vite, so nothing needs a deploy. `npm run check` and the build pass.

## [2026-12-22] todo | Task 57 filed: a checked model of orders and payouts, and charts of the main flows

My-personal-skills read this repo for code whose steps can happen in more than one order. What qualifies: orders to payouts. The reading left four suspicions, none run yet. The brief also asks for `docs/user-flows.md` and takes house-style 1.11.0. See [the brief](briefs/done/57-a-checked-model-of-orders-and-payouts.md).

## [2026-12-22] todo | Tasks 58 to 63 filed: an improvements sweep

Agents read this repo on 2026-12-22 for faults, dead code and structure, and each finding was read again in the code
before it became a brief. Nothing was built.

- [Task 58](briefs/done/58-a-file-with-a-romanian-name-downloads.md), A file with a Romanian name downloads: ș, ț or ă
  in a file's name gave a 500 after the download was counted.
- [Task 59](briefs/done/59-an-expired-listing-leaves-the-shop-at-its-hour.md), An expired listing leaves the shop at
  its hour: expired listings stayed on sale until midnight UTC.
- [Task 60](briefs/done/60-a-listing-keeps-a-cover-when-its-first-picture-goes.md), A listing keeps a cover when its
  first picture goes: deleting the first picture left cards without one.
- [Task 61](briefs/done/61-a-phone-number-can-be-verified.md), A phone number can be verified: the code in the log was
  never the right one.
- [Task 62](briefs/done/62-exports-nobody-uses-go.md), Exports nobody uses go: ten names that appear in no other
  place.
- [Task 63](briefs/done/63-the-inbox-says-when-it-could-not-load.md), The inbox says when it could not load: four views
  took a failed load for an empty one.

## [2026-12-22] todo | Task 64 filed: the seller's phone route goes

The owner decided the question that task 62 had left open: the button that showed a seller's phone number doesn't come
back, and its route goes. [Task 64](briefs/done/64-the-sellers-phone-route-goes.md) removes it, and task 62 now points
there.

## [2026-12-22] done | Dependencies: faulty packages moved

From a dependency audit. `semver` 7.8.1 to 7.8.6 (GHSA-rfgr-cjwv-66j6), in `backend/package-lock.json` only. It reaches the server under `fastify`, which compares plugin versions with it, not outside input, so it ships with the next deploy. The build passes, and typecheck, lint, format and the convention checks. The tests ran on a machine at load 15 to 30: with four workers, two files failed only on their 5 s limit, `backend/app/src/features/auth/attempt-limit.test.ts` and `backend/app/src/features/users/routes.test.ts`. Each passed alone with `--testTimeout=30000 --hookTimeout=30000` on the command line (23 and 5 tests), and counts as passed. The other 27 backend files passed within the limit, and the frontend's 172 tests.

## [2026-12-22] todo | Tasks 65 to 73 filed: a deeper improvements sweep

An agent read this repo and ran it on made-up data, and each finding was checked again in the code before it became a
brief. Nothing was built.

- [Task 65](briefs/done/65-a-buyer-reaches-the-files-of-a-paused-listing.md), A buyer reaches the files of a paused
  listing: a paid file stays downloadable from Comenzile mele when the seller pauses the listing or it expires.
- [Task 66](briefs/done/66-the-account-page-shows-and-keeps-the-whole-profile.md), The account page shows and keeps
  the whole profile: saving your name no longer empties your bio, and a restart of the server no longer signs you out.
- [Task 67](briefs/done/67-the-search-filters-filter.md), The search filters filter: the format, licence, verified
  author and price filters show the listings they name.
- [Task 68](briefs/done/68-a-listing-goes-live-with-its-price-and-its-30-days.md), A listing goes live with its price
  and its 30 days: a price that wasn't saved can't become a free listing, and an old draft gets its full 30 days.
- [Task 69](briefs/done/69-a-conversation-opens-on-its-messages-and-times-are-local.md), A conversation opens on its
  messages, and times are local: a conversation shows its messages when it opens, and "acum" means now.
- [Task 70](briefs/done/70-every-listing-of-yours-can-be-reached.md), Every listing of yours can be reached: a seller
  with more than 12 listings can edit, renew and pause all of them.
- [Task 71](briefs/done/71-long-transfers-finish-or-say-so.md), Long transfers finish or say so: a download survives a
  weak signal, and a file over the limit is refused instead of cut.
- [Task 72](briefs/done/72-a-table-test-over-the-routes-that-change-a-listing.md), A table test over the routes that
  change a listing: the ownership rules of listings, files, pictures, bundles and conversations each have a test.
- [Task 73](briefs/done/73-the-password-tests-hash-cheaply.md), The password tests hash cheaply: the test of the wrong
  password limit takes a ninth of the processor time.

Tasks 57, 61, 62 and 63 were extended the same day: two more states for the model, the newest code counts the guesses,
six components nobody shows, and four actions that fail without a word.

## 2026-12-22 — Brief 68: a listing goes live with its price and its 30 days

The wizard waits for each save, a draft's 30 days start at its first publish, prices below 0 are refused, a waiting
order follows the listing's price, and a file with no extension can be bought. Needs `piataro all`.

## 2026-12-22 — Brief 59: an expired listing leaves the shop at its hour

Every SQL comparison of `expires_at` goes through `expiryIs`, so a listing no longer counts as live until midnight UTC
on its last day. Needs `piataro server`.

## 2026-12-22 — Brief 73: the password tests hash cheaply

`testing/cheap-hash.ts` makes the test person's hash in `attempt-limit.test.ts`, which now takes about a sixth of the
processor time. `tokens.test.ts` holds the default cost of `hashPassword`. No deploy.

## 2026-12-22 — Brief 58: a file with a Romanian name downloads

The download header carries `filename` in plain ASCII and `filename*` with the whole name
(`lib/content-disposition.ts`), and a download is counted only once the file is found. Needs `piataro server`.

## 2026-12-22 — Brief 60: a listing keeps a cover when its first picture goes

Deleting a picture renumbers the rest from 0, and a migration repairs the listings with none at position 0. Needs
`piataro server`.

## 2026-12-22 — Brief 61: a phone number can be verified

The log line carries the code that was made and stands in for the SMS, five wrong guesses end a code, and a new code
ends the older ones. Needs `piataro all`.

## 2026-12-22 — Brief 66: the account page shows and keeps the whole profile

A password sign-in loads the whole profile, a saved change stays, only a 401 drops the token, and a listing page keeps
what is being typed while it refetches. Web only: `piataro deploy`.

## 2026-12-22 — Brief 67: the search filters filter

The format and licence filters filter, "Autor verificat" returns the listings' own ids and dates, and a price limit
keeps free listings. API only: `piataro server`.

## 2026-12-22 — Brief 63: the inbox says when it could not load

Messages, a seller's page and earnings that do not load say so and offer a retry, and a failed action says so. Web
only: `piataro deploy`.

## 2026-12-22 — Brief 69: a conversation opens on its messages, and times are local

A conversation opens on its messages with the writing field in view, server times are read as UTC, one card shows one
number of days, and a server fault no longer reads as a missing listing. Web only: `piataro deploy`.

## 2026-12-22 — Six small repairs after the day's briefs

A missing conversation stays said through the list's refetches, `verified=false` no longer reads as true, reviews that
fail to load say so, the renew button says "1 zi", a late 401 leaves a newer token alone, and the orders spec no longer
depends on when the list is asked for. `piataro all`.

## 2026-12-22 — Brief 71: long transfers finish or say so

A download survives a long pause, a failed one says so, an upload over 500 MB or broken off leaves nothing on the disk,
and deleting an unsold listing removes its files. `piataro all`.

## 2026-12-22 — Brief 62: exports nobody uses go

Ten unused names and six components that were never shown are deleted. Nothing to deploy on its own.

## 2026-12-23 — Brief 64: the seller's phone route goes

The route that answered a seller's number is deleted with its schema and client function; no page called it. Tests hold
that the listing, the public profile and the conversation replies carry no seller's number. `piataro all`.

## 2026-12-23 — Brief 57: orders and payouts are model-checked, and the flows are charted

`verify-orders` tries every order of steps from Buy to the payout, a test walks each broken path on the real routes, and
`docs/user-flows.md` charts selling, buying, reviewing and the payout. Two presses of Buy at once make one order. A
failed checkout can take a paid order with it once the provider can fail (task 90), and a sold listing can lose its last
file (task 91). house-style 1.11.2. Nothing to deploy.

## 2026-12-23 — Briefs 74, 75 and 92 filed

[74](briefs/done/74-the-legal-pages-say-less-and-sign-in-ignores-capitals.md): the legal pages say only what is true and
that this is a demo, and sign-in ignores capitals in the address.
[92](briefs/done/92-buying-and-activating-look-at-the-date.md): buying and activating look at the listing's date, a price of 0
reads "Gratuit", and signing in from a listing leads back to it.
[75](briefs/blocked/75-a-new-password-signs-out-the-other-devices.md) waits in `blocked/` until somebody besides the owner can
sign in: a new password signs out the other devices.

## 2026-12-23 — A bundle's list follows its sales

After the first paid order a seller can add listings to a bundle but not take them out, and an empty list turns the
bundle off while its buyers keep their files. A bundle holds its seller's own listings, each once, and no other bundle.
The list is checked and saved in one transaction ([bundles](wiki/bundles.md)). `piataro all`.

## 2026-12-23 — The search box suggests what the search finds

`GET /listings/suggest` gives the titles of published, unexpired listings, 20 at most, and nothing for an empty `q`; the
popup stays shut until something is typed ([search](wiki/search.md)). `piataro all`.

## 2026-12-23 — One table test over who may change what

`features/ownership.test.ts` asks every route that changes a listing, or reaches into a conversation, as a stranger, and
fails when such a route has no line ([brief 72](briefs/done/72-a-table-test-over-the-routes-that-change-a-listing.md)).
No deploy.

## 2026-12-23 — Bought files stay reachable

Each order says whether its listing's page can be opened. When it can't, Comenzile mele and the page after paying list
the files under the order, and a list that fails to load offers a retry
([brief 65](briefs/done/65-a-buyer-reaches-the-files-of-a-paused-listing.md)). `piataro all`.

## 2026-12-23 — Every listing of yours can be reached

"Anunțurile mele" and the bundle editor have page buttons, the dashboard asks for the listings that expire within 7 days
(`GET /me/listings?expiring_days=`), the editor shows a bundle's paused and expired listings, and a published listing is
in the list at once ([brief 70](briefs/done/70-every-listing-of-yours-can-be-reached.md)). `piataro all`.

## 2026-12-23 — The legal pages say less, and sign-in ignores capitals

Confidențialitate, Cookies, Contact and Ajutor lose the retention and answer times and list only what the app keeps,
Termeni, Confidențialitate and Cookies say that this is a demo, and sign-in takes an email in any capitals
([brief 74](briefs/done/74-the-legal-pages-say-less-and-sign-in-ignores-capitals.md)). `piataro all`.

## 2026-12-23 — A sold listing keeps a file

The last file of a listing that is active or has any order stays, also when two files are deleted at once, and Activate
needs a file ([brief 91](briefs/done/91-a-sold-listing-keeps-a-file.md)). `piataro all`.

## 2026-12-23 — A failed checkout leaves the order waiting

When a payment page can't be opened, the order stays `pending` and the error is logged with the order's id
([brief 90](briefs/done/90-a-failed-checkout-leaves-the-order-waiting.md)). `piataro server`.

## 2026-12-23 — Buying and activating look at the date

An expired listing can't be bought, Activate on one says to renew it first, a price of 0 reads "Gratuit" everywhere a
price is shown, and signing in from a listing leads back to it
([brief 92](briefs/done/92-buying-and-activating-look-at-the-date.md)). `piataro all`.

## 2026-12-23 — An order remembers the listings it paid for

An order of a bundle keeps its own list, `order_items`, written with the order in one transaction, and a buyer's access is
read from it. It grows while the order waits and stays as it is once paid, so the seller changes the bundle freely
([bundles](wiki/bundles.md)). `piataro all`, with a copy of the database first: it has a migration.

In the bundle's editor Save is off while the switch is on and nothing is ticked: only the switch turns a bundle off.

## [2026-12-24] todo | Tasks 93 to 94 filed: the open todos become briefs

The owner had the Backlog's open todos read on 2026-12-24 and asked for every item to be built, with two rules: stored
data stays as it is, and a person sees no difference without an approved drawing. Each item was checked again in the
code before it became a brief. Nothing was built.

- [Task 93](briefs/done/93-a-time-without-a-zone-is-read-as-utc.md), A time without a zone is read as UTC: the server
  reads sqlite's own time form as utc everywhere, so a listing keeps its last hours on any machine.
- [Task 94](briefs/done/94-a-free-listing-passes-the-price-step-again.md), A free listing passes the price step again:
  a listing marked as free goes on from the price step however often it is opened.

## 2026-12-25 — The status page says Mercatus is live

[status.md](wiki/status.md) still said "Not deployed yet". The web app being served was built on 2026-12-22, with the Mercatus
name and the Roman identity in it, and the API answers `/health` and `/listings`. Which server change is out wasn't checked,
so the "ready for deploy" notes on the briefs stay as they were written.

## 2026-12-25 — The web app's README, written from zero

[frontend/README.md](../frontend/README.md) was still Vite's template with one real section, the rule about `any`. It now says
what the folders hold, how to run it and four house rules, that one included. The README's pictures were taken again from
`main` at `6fb5a51`: the pictured screens are the same, so the files stay.

## 2026-12-25 — A time without a zone is read as UTC

The server reads every stored time through `storedDate`, which takes SQLite's own form as UTC, so on a machine in Romania
a listing opens until its last hour ([brief 93](briefs/done/93-a-time-without-a-zone-is-read-as-utc.md)). `piataro server`.

## 2026-12-25 — A free listing passes the price step again

With "Gratuit" on, the number in the switched-off price field isn't judged any more, in the wizard and on the edit page
([brief 94](briefs/done/94-a-free-listing-passes-the-price-step-again.md)). `piataro deploy`.

## 2026-12-25 — Captured: the reminder mail names the day in the server's zone

And two smaller things noticed during brief 93 ([the todo](todos/the-reminder-mail-names-the-day-in-the-servers-zone.md)).

## 2026-12-25 — ward-auth 1.4.0

`backend/app/vendor/ward/` holds ward-auth 1.4.0, byte for byte the libraries repository's copy. No code of the
marketplace changed: it uses the library's Ward client alone. It deploys with the next backend change.

## 2026-12-25 — The log has each request's path, without its query

A request's line has its method, path, host, caller, status and time. The query stays out, and with it the words of a
search, what the suggestions are asked for, and the one-time code of the way back from Ward (`loggedRequest` in
`backend/app/src/app.ts`). `LOG_LEVEL` works as before. `piataro server`.

## [2026-12-27] todo | Tasks 95 to 97 filed: the open todos become briefs

The owner had the Backlog's open todos read on 2026-12-27 and asked for every item to be built, with two rules: stored
data stays as it is, and a person sees no difference without an approved drawing. Each item was checked again in the
code before it became a brief. Nothing was built.

- [Task 95](briefs/done/95-the-reminder-mail-names-the-day-in-romania.md), The reminder mail names the day on which a
  listing ends in Romania: the reminder mail names the last day in Romania's time zone.
- [Task 96](briefs/done/96-the-edit-pages-price-section-is-headed-pret.md), The edit page's price section is headed
  "Preț": the edit page's price section is headed "Preț".
- [Task 97](briefs/done/97-one-function-writes-a-pictures-address.md), One function writes the address of a stored
  picture: the address of a stored picture is written by one function.

## 2026-12-27 — The reminder mail names the day in Romania

The mail that says when a listing ends names its last day in Romania's time zone. The deployed server runs in UTC and
dated a listing that ends just after midnight in Romania the day before
([brief 95](briefs/done/95-the-reminder-mail-names-the-day-in-romania.md)). `piataro server`.

## 2026-12-27 — The edit page's price section is headed "Preț"

It said "Locație și preț", and a listing has no location
([brief 96](briefs/done/96-the-edit-pages-price-section-is-headed-pret.md)). `piataro deploy`.

## 2026-12-27 — One function writes the address of a stored picture

`imageUrl` in `backend/app/src/lib/image-url.ts` takes the place of four copies, and every reply is as before
([brief 97](briefs/done/97-one-function-writes-a-pictures-address.md)). `piataro server`, with no hurry: nobody sees a
difference.

## [2026-12-29] todo | Tasks 98 to 99 filed: the open todos, sorted

Every open todo was read against today's code. What was already repaired is closed, what waits on something outside
stays, and the rest became these briefs. Nothing was built.

- [Task 98](briefs/done/98-the-mails-button-opens-the-listing.md), The mails' button opens the listing: the button in
  the reminder mail and in the first-download mail leads to the listing's page.
- [Task 99](briefs/done/99-an-uploaded-profile-picture-shows-on-the-profile.md), An uploaded profile picture shows on
  the public profile: the API answers the full address of a profile picture everywhere, so an uploaded one shows on
  the public profile.

## 2026-12-29 — The mails' button opens the listing

The button and the plain-text link in the expiry reminder and in the mail about a first download led to `/anunt/<id>`,
which the site doesn't have. They lead to the listing's page, `/anunturi/<id>`, and a test ties the link to the web
app's route file ([brief 98](briefs/done/98-the-mails-button-opens-the-listing.md)). `piataro server`.

## 2026-12-29 — An uploaded profile picture shows on the public profile

The server answered the stored key of an uploaded picture, so the public profile showed a broken one. The two replies
about oneself, the public profile's and the sign-in's give the full address now; the stored rows are as before
([brief 99](briefs/done/99-an-uploaded-profile-picture-shows-on-the-profile.md)). `piataro server`.

## [2026-12-31] maintenance | mise.toml beside .nvmrc

`mise.toml` names Node 26.15.0 beside `.nvmrc`, because mise doesn't read that file by itself. `mise install` and
`nvm install` now give the same Node, and a change of the version changes both files.
