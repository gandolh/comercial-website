---
summary: What an unslop pass would change in Mercatus's UI text and look, researched 2026-12-01 (brief 31, nothing changed). Words, 99 findings in Romanian (74 Change, 7 Owner, 18 Keep), mostly Romanian title case and padding; look, 2 detector hits (both Keep) and 20 judged findings (9 Change, 2 Owner, 9 Keep). The Change rows wait in the todo for the owner's go.
updated: 2026-12-11
---

# AI tells in Mercatus's text and look

Research for [brief 31](../briefs/done/31-find-the-ai-tells-in-the-ui-text.md). Nothing outside `corpus/` changed. The 74 + 9 Change
rows are in [the todo](../todos/unslop-the-ui.md), which waits for the owner's go. Quoted strings are copied from the
source as of 2026-12-01. Mercatus keeps its beige on purpose (the Roman identity is the approved look), so the ground colour is not drift.

## Summary

| Part | Measure | Count |
|---|---|---|
| Words | UI strings read (hand count by line: 343 locale values the app reads, plus about 550 source lines of text, each ternary branch and template literal once) | about 900 |
| Words | Files read | 2 locale files, `frontend/index.html`, 61 files in `frontend/src` that hold Romanian text, 4 backend files (`lib/email.ts`, `features/auth/routes.ts`, the error plugin, `lib/api-error.ts`) |
| Words | Findings | 99: 74 Change, 7 Owner, 18 Keep |
| Words | Change by pattern (a row can carry two) | 17 title case: 31. 13 dashes: 16. 20 cheer and chatbot phrases: 13. 23 padding ("cu succes", "Te rugăm"): 8. 11 two names: 3. 27 filler: 3. 25 vague error: 2. 19 quotes: 2. 18 glyph: 1. 22 hedge: 1 |
| Look | Files given to the detector (all of kinds it scans) | 243: 135 `.tsx`, 106 `.ts` (5 tests), 1 `.css`, 1 `.html` |
| Look | Detector hits, by rule | 2: `border-accent-on-rounded` 2 (both Keep) |
| Look | Judged findings (the two detector hits are one Keep row) | 20: 9 Change, 2 Owner, 9 Keep |

Mercatus has little of the loud slop: no AI vocabulary, no emoji, no gradient text, glow, eyebrow chip, bounce or
purple palette. The words cluster in two places. First, Romanian title case
on labels and headings (31 rows, most in strings the board drew that way). Second, success and cheer padding on
the screens the board did not draw: "cu succes!", "Te rugăm să", "Inspiră-te ... chiar acum!". The look is clean on
the drawn screens (Home, Category, Detail); the drift is on the undrawn ones (Settings, Dashboard, Contact, About) and in
the emails, which still use the retired blue.

## What was searched
- **Words.** The two locale files (591 and 421 lines), `frontend/index.html`, the 74 files in `frontend/src` with
  Romanian text (a grep for ă â î ș ț found 501 lines; an attribute grep for `label|placeholder|title|aria-label|alt|
  hint|message` caught the strings without diacritics; then each file was read at its text lines), and in
  `backend/app/src` the email builders and the error text. No web manifest, no meta description. Not searched: tests,
  comments, the corpus, seed data, listing text. The English locale is never shown (`frontend/src/core/lib/i18n.ts:9`
  fixes `lng: "ro"`, no switch), so its pairs are listed in the todo and no finding is English-only.
- **Greps run** (each over both locales, `index.html`, `frontend/src` and `backend/app/src`, tests and vendor left out):
  the punctuation set `—`, `–`, `…`, `...`, `“ ” ‘ ’ „`, `!` inside strings; emoji ranges; the skill's AI vocabulary
  (additionally, crucial, delve, enhance, seamless, robust, leverage, utilize, empower, elevate, unlock, journey,
  vibrant, effortless, powerful, tapestry, pivotal, showcase, foster, landscape, streamline, comprehensive); the UI
  phrases (`Oops|Whoops|Uh oh|Successfully|Something went wrong|Please |Welcome to|Get started|Let's|Click here`, and
  `Click <` because the email's link is split); Romanian puffery and filler (`de excepție`, `unic`, `neuitat`,
  `experien`, `pasiune`, `calitate superioar`, `vă rugăm`, `Te rugăm`, `în vederea`, `cu scopul de a`, `cu succes`,
  `soluți`, `ideal`, `perfect`); and `A apărut o eroare`. Results: no AI vocabulary and no `Oops`, `Welcome to` or
  `Get started` anywhere; no emoji (one `✓` glyph); 0 curly apostrophes; `Please ` and `successfully` only in the dead
  English locale (listed as pairs); `Click <a>here</a>` once (`auth/routes.ts:173`); `cu succes` 5 times and `Te rugăm`
  6 on the Romanian side; `A apărut o eroare` in 3 source places (one, `ErrorCard.tsx:12`, never shown). `unic`, `ideal` and `perfect` matched only seed data
  (`backend/app/src/seed-samples.ts`, not UI text) and one placeholder (`Stare Perfectă`). Then every string was read
  and every thing the UI names was listed.
- **Look.** On 2026-12-01, from the repo root: `node <run folder>/impeccable/scripts/detect.mjs --json frontend/src
  frontend/index.html`. Stderr was empty (not degraded); exit code 2, which it uses when it finds something. No
  `.impeccable` config and no `DESIGN.md`, so no ignores were loaded; with 2 hits the `--no-config` rerun was not
  needed. It reads TSX, JSX, CSS and HTML by pattern, and every file here is one of those kinds; the backend's email
  HTML it does not read (read by hand). I then grepped `gradient`, `animate-*`, `border-l/r-`, `backdrop-blur`,
  `shadow-*`, `rounded-*` and raw colours, and read the settings, dashboard, contact, about and public-profile screens.
- **Approved design.** `design/estate-redesign/` (twins of Home, Category and Detail, board notes, critiques,
  `directions/`) and `design/roman-rebrand/` (comps approved 2026-11-21, critique). I stripped the tags from every comp
  and grepped each candidate. Home, Category and Detail are drawn; Settings, Dashboard, Contact, About, the wizard,
  orders, invoices, messages and the legal pages are not.
- **Left out.** Rendered checks need a running app. The 106 locale keys no code reads are not UI text.

## The words, before and after
The patterns that show best. All 74 Change rows, with `file:line`, are in the todo.

| File and line | Today | Proposed | Pattern |
|---|---|---|---|
| `frontend/src/app/modules/settings/components/PasswordSection.tsx:47` | `Parola a fost schimbată cu succes!` | `Parola a fost schimbată.` | 23, 20 |
| `frontend/public/locales/ro/common.json:553` | `Mulțumim! Poți descărca activul digital acum.` | `Poți descărca activul digital.` | 20 |
| `frontend/public/locales/ro/common.json:249` | `Inspiră-te și postează primul tău anunț chiar acum!` | `Postează un anunț ca să apară aici.` | 20, 27 |
| `frontend/src/app/modules/legal/pages/ContactPage.tsx:10` | `Suntem aici pentru a te ajuta. Alege canalul potrivit nevoii tale.` | `Alege canalul potrivit.` | 20, 27 |
| `frontend/public/locales/ro/common.json:283` | `Previzualizare — exact cum vor vedea cumpărătorii anunțul tău` | `Previzualizare, exact cum vor vedea cumpărătorii anunțul tău` | 13 |
| `frontend/src/app/modules/legal/pages/DesprePage.tsx:18` | `din România — designeri, programatori, muzicieni,` (and `scriitori — care vor` on line 19) | `din România (designeri, programatori, muzicieni, scriitori) care vor` | 13 |
| `frontend/public/locales/ro/common.json:15` | `Categorii Populare` (drawn) | `Categorii populare` | 17 |
| `frontend/src/app/modules/categories/components/ResultsBand.tsx:292` | `Autor Verificat` (drawn in title case) | `Autor verificat` | 17 |
| `frontend/src/app/modules/dashboard/pages/MyListingsPage.tsx:205` | `listing.priceRon ? ... : "Preț negociabil"` | `"Gratuit"` (no price means free; every other screen says Gratuit) | 11 |
| `backend/app/src/features/auth/routes.ts:173` | `Click <a href="${verificationLink}">here</a> to verify your email.` (its subject, line 172, is the English `Verify your email`) | `<a href="${verificationLink}">Confirmă adresa de email</a>.` | 20 |
| `backend/app/src/lib/email.ts:141` | `&ldquo;${listingTitle}&rdquo;` (English-style quotes in Romanian text) | `&bdquo;${listingTitle}&rdquo;` | 19 |

Title case: the board drew `Categorii Populare`, `Adaugă Anunț`, `Tip Licență`, `Resetează Filtre` and `Autor Verificat`
that way, so by the drawn-string rule a purely mechanical case fix is a Change row; only `Vânzător verificat` is also
ruled (`decisions.md:122`). Category names are Owner call 3, `Resetează Filtre`/`Filtrele` is Owner call 9.
Keep rows (each with its reason):

| File and line | Text | Reason |
|---|---|---|
| `frontend/public/locales/ro/common.json:9-24` | `Caută în toată`, `România`, `Ce cauți astăzi?`, `Caută`, `Vezi toate categoriile`, `Vrei să vinzi ceva rapid?`, `Cum funcționează?`, `Încarcă mai multe anunțuri` | Word for word on the Home twins and rebrand comps |
| `frontend/public/locales/ro/common.json:51` | `Fără previzualizare` (and `Toate drepturile rezervate.` at `:90`) | Drawn on the twins; the footer year is the Roman numeral, `<RomanYear />` (`frontend/src/core/components/layout/Footer.tsx:38`) |
| `frontend/src/app/modules/auth/pages/LoginPage.tsx:31` | `Mercatus este o demonstrație: doar proprietarul are cont.` | States the demo's one fact; `frontend/e2e/rename.spec.ts:16` asserts it |
| `frontend/src/app/modules/legal/pages/ContactPage.tsx:46` | `... adresele de mai sus sunt exemple: nu primesc e-mailuri.` | A fact, and a test (`rename.spec.ts`) checks the page |
| `frontend/src/app/modules/legal/pages/` (Termeni, Confidențialitate, Cookies) | The legal text | Tied to statutes (brief 28); clause numbers are legal numbering, not numbered labels |
| `frontend/src/app/modules/legal/pages/AjutorPage.tsx:7-95` | The FAQ answers | Plain answers with the numbers (5 a week, 30 days, 500 MB); the facts that are wrong are in Found while reading |
| `frontend/public/locales/ro/common.json:134`, `PhoneVerifyModal.tsx:73` | `Mod Dezvoltare: Folosește codul 123456` | Shown only when `isDev` |
| `frontend/src/app/modules/auth/services/ward.ts:23-30`, `too-many-tries.ts:11`, `WardSection.tsx:63` | The Ward messages, `Prea multe încercări. Încearcă din nou ${when}.`, `„Intră cu Ward”` | Cause, then next step; `„…”` is correct Romanian; `frontend/e2e/too-many-tries.spec.ts:26` asserts the second |
| `Nu am putut încărca anunțurile.` and eight more (`ErrorCard` callers) | The load errors | Each names what failed and offers a retry button; the vague default (`ErrorCard.tsx:12`) is never shown, since all 9 callers pass a message |
| `Se încarcă...`, `Se descarcă...`, `Se trimite...` and the other `...` progress strings | Progress words | Each names a real wait; no pattern |
| `frontend/src/app/modules/dashboard/components/EarningsSection.tsx:28-72` | `Câștiguri`, `comisionul`, `Retragerile sunt simulate: nu se transferă bani.` | The glossary's `_Avoid_ withdrawal` is about code names; the Romanian UI word is `retragere`; the colon explains |
| `frontend/src/app/modules/categories/components/filterModel.ts:40` | `${formatRON(min ?? 0)} – ${formatRON(max ?? PRICE_MAX)}`; the same dash in `frontend/src/core/components/ui/Slider/Slider.tsx:83`, `1–5 stele` (`ro:505`), `Luni–Vineri, 09:00–18:00` (`ContactPage.tsx:79`) | Numeric ranges, not connectors; the rebrand critique fixed the spaced en dash (fix 5) |
| `frontend/src/core/components/ui/Pagination/Pagination.tsx:30` | `…` | The skipped pages glyph |
| `frontend/src/app/modules/invoices/` (forms, errors) | Field names `CUI`, `Reg. Com.`, `IBAN`, sample data `S.C. Exemplu S.R.L.` | Fiscal terms of art and placeholders. Removed with brief 35 |
| `backend/app/src/lib/email.ts:126,178,240` | `Bună, ${recipientName}!` greeting | A greeting, not a neutral message; tests in `reminders/service.test.ts` and `messaging/routes.test.ts` match `Bună` |
| `frontend/public/locales/ro/common.json:387-391` | The cookie banner and `Acceptă toate` / `Respinge toate` | Plain; `esențiale` is the statute's word for the cookie class |
| `frontend/src/app/modules/dashboard/pages/DashboardPage.tsx:59` | `{displayName}!` after `Bună` | A greeting, not a neutral message |
| `frontend/src/app/modules/dashboard/pages/MyListingsPage.tsx:284` | `Ești sigur că vrei să ștergi acest anunț? Această acțiune nu poate fi anulată.` | Names the consequence |

## The look, before and after
The detector's two hits, then the hand-read findings.

| File and line | What is there | Verdict | Rule or test point |
|---|---|---|---|
| `frontend/src/app/modules/messaging/pages/ConversationPage.tsx:49` and `ConversationsPage.tsx:34` | `border-b-2 border-primary` on a `rounded-full` 32 px loader | Keep: a spinner's open arc, not a card accent | Detector `border-accent-on-rounded` |
| `frontend/src/app/modules/dashboard/components/StatCard.tsx:26` | A 48 px icon tile above each of four stat numbers | Change: drop the tile | Icon tile over a heading |
| `frontend/src/app/modules/settings/pages/SettingsPage.tsx:23` (and `:64`, `PasswordSection.tsx:61`, `WardSection.tsx:49`) | A round icon badge before each section title | Change: drop the badges | Icon tile beside a heading |
| `frontend/src/app/modules/settings/pages/SettingsPage.tsx:100` | A tinted bordered box inside a settings card | Change: plain text with its icon | Cards in cards |
| `frontend/src/app/modules/settings/components/ProfileSection.tsx:87` | `bg-surface-container-lowest p-6 shadow-sm` with an `h3` title, while the other sections sit on `bg-surface-container-low` with a badge and an `h2` | Change: one style | One control styled two ways |
| `frontend/src/app/modules/settings/pages/SettingsPage.tsx:21` | `shadow-sm`, the default grey shadow (seven more places; `shadow-md` at `MyListingsPage.tsx:180`) | Change: `shadow-card` | Off-token shadow |
| `frontend/src/app/modules/public-profile/pages/PublicProfilePage.tsx:31` | `rounded-3xl` (24 px) in a 6 px system | Change: `rounded-2xl` (mapped to 6 px) | Radius drift |
| `frontend/src/app/modules/legal/pages/ContactPage.tsx:102`, `DesprePage.tsx:71` | An icon over each contact title; four feature rows and six tiles led by icons | Change: drop the icons | Icon tile, icon-led list |
| `backend/app/src/lib/email.ts:100` | The retired blue `#0056D2` and Inter in all three emails | Change: the identity's colours | Palette drift |
| `frontend/src/app/modules/categories/components/ResultsBand.tsx:274,286` | Pill chips (`rounded-3xl`, 44 px) | Keep: the rebrand comps' `.chip` is `border-radius:22px` | Drawn |
| `frontend/src/app/modules/listings/pages/ListingDetailPage.tsx:384`, `SettingsPage.tsx:118` | Two buttons with no handler | Owner call 8 | Invented affordance |
| `frontend/src/index.css:116`, `core/components/ui/Card/Card.tsx:22` | A 1 px edge and a soft `shadow-card` on cards | Owner call 7 | Thin border, wide soft shadow |
| `frontend/src/core/components/ui/Skeleton.tsx:7` | `motion-safe:animate-pulse` placeholders (and the other `animate-pulse` placeholders) | Keep: `motion-safe` only; Tailwind's soft pulse, no pulsing dot | Gratuitous motion |
| `frontend/src/core/components/layout/Footer.tsx:58,63` | Share and email buttons that do nothing | Keep: drawn "as drawn" in the board's notes | Invented affordance |
| `frontend/src/app/modules/home/pages/HomePage.tsx` and `brand/` | The tablet, columns, niches, frieze, laurel | Keep: the approved Roman identity | Decoration |
| All screens | Material Symbols names as icons (`material-symbols-outlined`), no emoji | Keep: a drawn icon set, not emoji | Emoji as icons |
| `frontend/src/app/modules/listings/pages/ListingDetailPage.tsx:365-373` | A shield icon and a tip in a plain row | Keep: not a card, the tip is facts | Product slop test |
| Section titles with `border-gold` | A gold rule under titles | Keep: drawn ("Cinzel section titles over a gold rule") | Decoration |
| `frontend/src/index.css:82` | Cinzel on titles only | Keep: the identity's rule, user content stays in Alegreya | Display font in labels |

Not found: gradient text (the one `linear-gradient` is the chip rail's fade, `ResultsBand.tsx:252`), glows, halos, a
purple-to-blue palette, eyebrow chips, numbered labels (legal clause numbers are statute numbering), bounce, all-caps
body text (`uppercase` 0 times), side stripes (0 `border-l/r`), raw hex colours in components (0).

## Owner calls
1. **Marketing claims on drawn Home text.** `ro:11` `Descoperă mii de active digitale verificate, ... muzică de calitate.`,
   `ro:18` `Cele mai noi oportunități selectate pentru tine`, `ro:21` `Alătură-te celei mai active comunități din România.`,
   and (undrawn) `ro:152` `Găsește exact ceea ce cauți printre mii de anunțuri verificate.`. The demo holds a few sample
   listings and one account, so "mii" and "cea mai activă comunitate" are claims it cannot back, and "oportunități
   selectate pentru tine" is only the newest listings.
   - If it is reworded, drop the `!` that ends `ro:21` too (`... în mai puțin de 2 minute!`; en:21 likewise).
   - Keep the board's words. Or say what is there: `Anunțuri cu active digitale, de la software și grafică la ebook
     și muzică.`, `Cele mai noi anunțuri`, and cut the community sentence.
   - Recommendation: reword. The board approved the layout and the kind of copy; these claims are false on a demo. Answered by the owner, 2026-12-11: reword, "go with recommended" covers the words the board drew (the approval was of the look). Built 2026-12-11: [brief 51](../briefs/done/51-the-home-claims-and-the-reset-filters-wording.md).
2. **The About page's voice.** `DesprePage.tsx:12` `Piața digitală a creatorilor români.`, `:19` `Credim că activele`
   (line 19, continued on 20: `digitale de calitate merită o piață locală`), and the four-row "De ce Mercatus?". It promises `mai puțin de 3
   minute` (`:52`) where Home promises 2 (`ro:21`): one number, two values.
   - Keep it as marketing copy. Or cut it to what the app does and drop the minutes.
   - Recommendation: cut. It is not drawn, and the page's own demo notice (`:84`) already says what it is.
3. **Category names in title case with `&`.** `Grafică & Ilustrații`, `Cod Sursă`, `Invitații Digitale`, in four copies
   (`HomePage.tsx:14`, `CategoryIndexPage.tsx:6`, `CategoryStep.tsx:4`, `categories/types/index.ts:40`) and the
   locale. The board drew them.
   - Keep them as names. Or sentence case and `și`: `Grafică și ilustrații`, `Cod sursă`.
   - Recommendation: keep. They are fixed names, and one edit would touch every copy.
4. **Three verbs for signing in.** `Conectare` (`Navbar.tsx:128`, drawn), `Autentifică-te` (`LoginPage.tsx:31`,
   `AuthRequiredToast.tsx:9`), `Conectează-te` (`FavoriteToggle.tsx:37`).
   - Keep. Or one verb, `Conectează-te`, with `Conectare` as the noun.
   - Recommendation: one verb, since the nav word is drawn.
5. **`Descarcă Asset` or `activ`.** The drawn button keeps the English loanword; sentences say `activul digital` (`ro:553`)
   and `Activ digital plătit` (`ro:535`).
   - Keep the drawn button. Or `Descarcă activul` (changes the board's word).
   - Recommendation: keep; no test touches it.
6. **English text shown raw.** `BuyButton.tsx:57` shows `data?.message ?? data?.error`, and the error plugin sends
   English (`not found`, `rate limit exceeded`, from `lib/api-error.ts`); `AssetUploadStep.tsx:47` and `:60` show
   `error.message`, an English axios message.
   - Keep: the demo's only buyer is the owner. Or always show the Romanian `orders.buyButton.error`.
   - Recommendation: show the Romanian text. It is a code change, so it needs its own brief, not this pass. Answered by the owner, 2026-12-09 ("Go with recommended for all of them"): show the Romanian text. Built 2026-12-11: [brief 50](../briefs/done/50-error-text-shown-to-the-user-is-always-romanian.md); `AssetUploadStep` already does.
7. **Thin border and soft shadow on cards** (look). `shadow-card` and a 1 px `outline-variant` edge are the detector's
   family; the board measured them (cards 1.12 light, 1.20 dark).
   - Keep as approved. Or drop the shadow and rely on the edge.
   - Recommendation: keep.
8. **Buttons that do nothing** (look). `ListingDetailPage.tsx:384` `Raportează Anunțul` and `SettingsPage.tsx:118`
   `Contactează Echipa` have no handler; the Help page says reports are reviewed in 48 hours (`AjutorPage.tsx:79`).
   - Remove both until a report flow exists. Or leave them.
   - Recommendation: remove; a control that does nothing fails the slop test, and a demo has no team.
9. **`Resetează Filtre` or `Resetează Filtrele`.** Both are drawn: the band (`ResultsBand.tsx:214,305`) and the empty
   state (`ListingGrid.tsx:58`) are one action worded two ways.
   - Keep both as drawn. Or one form, `Resetează filtrele`.
   - Recommendation: one form; it rewords a drawn string, so it is not in the Change rows. Answered by the owner, 2026-12-11: one form, `Resetează filtrele`. Built 2026-12-11: [brief 51](../briefs/done/51-the-home-claims-and-the-reset-filters-wording.md).

## Found while reading (outside the counts; no pattern number)
- **English locale is dead.** It shows only for keys the Romanian file lacks, is stale (en:11 `electronics to dream
  homes`) and lacks 7 groups (`edit`, `renew`, `favorites`, `imageUpload`, `messaging`, `phoneVerify`, `actions`). 106 of
  449 Romanian keys are never read (all of `auth.forgotPassword`, `auth.resetPassword`, `legal.*`, most of `filters.*`), so the
  pass edits live keys only.
- **Missing keys print raw.** `ContactSellerModal.tsx:33` `common:errors.generic`, `PhoneVerifyModal.tsx:40`
  `common.error` and `:115` `phoneVerify.codeSentTo`, `ConversationPage.tsx:59` and `:89` (`common:messaging.back_to_messages`,
  `common:listings.free`): no key, no default.
- **Typos and stale help.** `AjutorPage.tsx:79` (`pagina de anunt exista`, `Raporteaza`), `TermeniPage.tsx:71`
  `Achizitionând`; the FAQ names an `Înregistrare` button (`AjutorPage.tsx:11`) and `Am uitat parola` (`:14`) that don't exist.
- **Plurals.** `ro:212` `Expiră în {{count}} zile` has one form, so `ExpiringSection.tsx:56-60`, which passes `count`, reads `1 zile` for one day; `MyListingsPage.tsx:33` passes no `count` to `ro:237`, so what it shows needs a rendered check.
- **Two `Nume afișat` fields** on one page (`SettingsPage.tsx:33` read only, `ProfileSection.tsx:92` editable).
- **Goods wording in a files shop.** `DetailsStep.tsx:48` `Ex: iPhone 13 Pro 128GB Stare Perfectă`, `:73` `Menționează
  starea, defectele (dacă există) și de ce îl vinzi.`

## What the pass would do

- **Files.** The Romanian locale (the English one for the pairs), about 26 files in `frontend/src/app/modules`, `frontend/index.html`,
  and in the backend `features/auth/routes.ts` and `lib/email.ts`. Owner calls, if taken, add files.
- **Tests that move.** `frontend/e2e/shell.spec.ts:98`, `overlays.spec.ts:33`, `filters.spec.ts:10,23,24`,
  `password.spec.ts:43`. `rename.spec.ts:5` (`/^Mercatus/`) still passes. No unit test asserts a changed string.
- **Deploy and size.** `node cli.ts piataro all` from vps-deploy (the static client and the emails both change).
  Sonnet, three commits (strings, look, emails), `npm run check` once at the end.
