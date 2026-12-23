# Task 74: The legal pages say less, and sign-in ignores capitals

**Depends on:** none.

**Builder:** Sonnet: text that is written out below, and one line in the sign-in.

**Before you start:** run `brief-board guide`.

Filed 2026-12-23. The owner's answer, 2026-12-23: yes to "legal pages say less, plus 'this is a demo'" and to "sign-in
ignores capitals in the email". The code was read before filing. Line numbers are from that day. The pages are in
`frontend/src/app/modules/legal/pages/`.

## Context

The privacy and cookie pages describe an app that Mercatus isn't.

- **Times after which data goes** (`ConfidentialitatePage.tsx:37-61`: 30 days, 2 years, 3 years, 7 years). Nothing in the
  API deletes data by its age, and no route deletes an account.
- **A button that isn't there.** The cookie page says that the choice can be changed with „Gestionează cookie-urile" at
  the bottom of the page (`CookiesPage.tsx:50`). The footer has no such button.
- **Cookies that aren't there.** The page lists session, functional and analytics cookies (`CookiesPage.tsx:23-40`). The
  app sets one cookie, for 10 minutes, when someone signs in with Ward
  (`backend/app/src/features/ward/routes.ts:12-13`). Three things are kept in the browser's storage: the sign-in
  (`frontend/src/core/lib/auth.ts:55`), the theme (`theme.ts:55`) and the answer to the cookie banner
  (`CookieConsent.tsx:42` and `:47`).
- **Answers that nobody sends.** Privacy promises one in 30 days (`:124`), Contact and Help in 2 working days
  (`ContactPage.tsx:68-75`, `AjutorPage.tsx:132-134`). Contact itself says that the addresses are examples.

**Sign-in is exact about capitals.** `findByEmail` compares the address as it was typed
(`backend/app/src/features/auth/store.ts:51-53`), and `create-owner` stores it in small letters (`create-owner.ts:16`). So
`Ana@Example.com` is refused for `ana@example.com`.

## Decisions

All settled. None is open.

- **The text gets shorter, not more legal.** Sentences that aren't true go. The statutes the pages cite stay as they are.
- **One line says that this is a demo**, under the title and date of Termeni, Confidențialitate and Cookies, in the style
  of Contact's line (`text-sm text-on-surface-variant`). One component, `DemoNote`, in
  `frontend/src/app/modules/legal/components/`, because the three pages show the same words:

  > Mercatus este o demonstrație. Conturile noi nu sunt deschise, plățile sunt simulate, iar firma și adresele de e-mail
  > sunt exemple.

- **Confidențialitate:**
  - Section 2: the „Retenție" line goes from every row. The data of „Date tehnice" becomes „Adresa IP, în jurnalul
    serverului".
  - Section 3 becomes: „Mercatus folosește un singur cookie, la conectarea cu Ward, și păstrează câteva date în browserul
    tău. Nu folosim cookie-uri de analiză. Detaliile sunt în Politica de cookies." The last three words are the link that
    is there today.
  - Section 4: the list and the paragraph under it become one sentence: „Ai drepturile prevăzute de GDPR: acces,
    rectificare, ștergere, restricționare, portabilitate, opoziție și retragerea consimțământului."
  - Section 5 becomes: „Nu vindem datele tale personale. Nu folosim un procesator de plăți, fiindcă plățile sunt
    simulate."
  - Section 6, about transfers, goes. „7. Plângeri" becomes „6. Plângeri".
- **Cookies:**
  - „Ce cookie-uri folosim" starts with: „Mercatus pune un singur cookie. Restul sunt date pe care site-ul le păstrează în
    browserul tău." Then four rows, without the badge „Necesar" or „Opțional":

    | Name | Scop | Durată |
    |---|---|---|
    | Conectarea cu Ward (cookie) | Leagă întoarcerea de pe pagina Ward de conectarea începută aici | Cel mult 10 minute |
    | Contul conectat (în browser) | Te ține conectat între vizite | Până te deconectezi sau până expiră conectarea |
    | Tema (în browser) | Ține minte tema aleasă | Până ștergi datele site-ului |
    | Răspunsul la banner (în browser) | Ține minte că ai răspuns la bannerul de cookie-uri | Până ștergi datele site-ului |

  - Under the rows: „Nu folosim cookie-uri de analiză sau de publicitate, așa că alegerea din bannerul de la prima vizită
    nu schimbă nimic deocamdată."
  - The section „Cum gestionezi preferințele" goes. „Setări browser" stays and says how to delete them.
- **Contact:** the section „Timp de răspuns" goes.
- **Ajutor:** „Echipa noastră de suport răspunde în 2 zile lucrătoare." becomes „Mercatus este o demonstrație, așa că
  adresa este un exemplu: nu primește e-mailuri."
- **„Ultima actualizare"** gets the day of the build on Confidențialitate and Cookies, in the same form („23 decembrie
  2026"). Termeni keeps its date: its terms don't change.
- **The cookie banner stays as it is.**
- **`findByEmail` compares without regard to capitals:** `email = ${email} COLLATE NOCASE`. The table already has an index
  of that kind (`backend/migrations/20260423120100_users.sql:13`), and it also finds an address that was stored with
  capitals. Two accounts can't differ only in capitals: `create-owner` makes the only ones that can sign in, and it looks
  for the small letters first.

## Files you OWN

- The five pages, and `frontend/src/app/modules/legal/components/DemoNote.tsx` (new)
- `frontend/e2e/legal-demo.spec.ts` (new)
- `backend/app/src/features/auth/store.ts` (`findByEmail`) and `routes.test.ts` beside it
- `corpus/wiki/legal-and-compliance.md`

## Files you must NOT touch

- `CookieConsent.tsx`, `Footer.tsx`, the terms' own sections, the specs that are there already

## What to do

1. Sign-in: a test that `Ana@Example.com` with the right password answers 200 for `ana@example.com`, and 401 with a wrong
   one. Then the line.
2. The pages, with the words above letter for letter, diacritics included.
3. The spec: the demo line stands on the three pages; Confidențialitate has no „Retenție" and no „30 de zile"; Cookies has
   no „Gestionează" and no „30 de zile"; Contact and Ajutor have no „zile lucrătoare".
4. Correct the wiki page: what the cookie page lists, and the demo line.

## Acceptance

- `rename.spec.ts`, `legal-citations.spec.ts` and `help.spec.ts` pass unchanged, and so do `a11y.spec.ts` and
  `overflow-390.spec.ts` for these pages.
- Screenshots of the five pages at 1280 and 390, looked at.
- On a page with cleared storage, after a visit and an answer to the banner, the browser's own list of cookies is empty
  and its storage holds nothing that the cookie page doesn't name.
- `npm run check` exits 0. Deploy step: the API and the web app (`piataro all`), the owner's.

## Outcome (2026-12-23)

- `findByEmail` compares with `COLLATE NOCASE`. The test signs in as `Ana@Example.com`: 200 with the right password, 401
  with a wrong one.
- The five pages carry the words written above. `legal/components/DemoNote.tsx` is the demo line on Termeni,
  Confidențialitate and Cookies; the last two are dated 23 decembrie 2026.
- `e2e/legal-demo.spec.ts` covers the demo line and what the pages no longer say.
- On a cleared browser, after a visit and an answer to the banner, there is no cookie, and `localStorage` holds only the
  banner's answer. `sessionStorage` holds `tsr-scroll-restoration-v1_3`, the router's scroll positions for the tab, which
  the cookie page doesn't name: the acceptance's last storage line is met for everything but that key. The page's text was
  given letter for letter, so it was left as written.
- Deploy, the owner's: `node cli.ts piataro all` from vps-deploy.
