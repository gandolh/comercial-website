# Task 35: Mercatus drops the invoice generator and the About page's pitch

**Depends on:** nothing. Runs before 33 and 34, so their audits don't walk screens that are going.
**Builder:** Sonnet: a removal across known files, with tests and docs following.
**Before you start:** run `brief-board guide` ([corpus/CLAUDE.md](../../CLAUDE.md)).

Filed 2026-12-02. After this brief, Mercatus is the marketplace alone: browse, sell, buy, message, review. The invoice
generator, its ANAF company lookup and the About page's two pitch sections are gone.

## Context

The owner wrote on 2026-12-02: "Mercatus looks good. Can you remove our services and keep only the good selling part
tho?" No screen is titled services, so the controller asked which part was meant, and the owner answered: the invoice
generator and the About page's tiles.

- **The invoice generator** ("Facturi", `/facturi`, PDF and e-Factura XML out) lives in
  [`frontend/src/app/modules/invoices`](../../../frontend/src/app/modules/invoices), wired in at
  [`frontend/src/app/routes/index.tsx`](../../../frontend/src/app/routes/index.tsx) (`invoicesRoutes`). Its server side
  is [`backend/app/src/features/invoices`](../../../backend/app/src/features/invoices) and the company lookup
  [`backend/app/src/features/anaf`](../../../backend/app/src/features/anaf), both registered in
  [`backend/app/src/app.ts`](../../../backend/app/src/app.ts). The wiki page [invoicing.md](../../wiki/invoicing.md)
  describes it, and `decisions.md` (2026-11-03) says "the offline generator stays": this brief overrides that call on
  the owner's word.
- **The About page** ([`DesprePage.tsx`](../../../frontend/src/app/modules/legal/pages/DesprePage.tsx)) has three
  sections: "Misiunea noastră", the "Ce vindem" tiles (six categories) and the "De ce Mercatus?" list (four promises).
  The last two go; "Misiunea noastră" and anything after the list stay.

## Decisions

All settled. None of them is open.

- **Code goes, data stays.** The migrations that made the invoice tables stay as they are, so the live database is not
  touched and an old row is never lost; the tables are simply unused. No new migration drops them.
- **Every way in goes with it**: the route, any menu, dashboard or account link that names Facturi (`status.md` lists a
  Facturi entry among the signed-in screens: find and remove it), the locale strings only these screens use, the e2e
  fixtures' screen entries, the README line and the docs' architecture and screenshot lines.
- **The wiki keeps the history.** `invoicing.md` gets a dated note at its top saying the feature was removed on the
  owner's ask and which commit removed it; `decisions.md`'s 2026-11-03 line gains the revisit, with the reason.
- **Shared code stays where something else uses it.** A helper the invoices module shares with another feature (PDF,
  money formatting, ANAF-free validation) stays if anything else imports it after the removal; knip says what is dead.
- **No copy is rewritten on the About page.** The two sections are removed whole; the page's spacing is checked so it
  doesn't end in a gap.
- The unslop todo's rows for removed files are marked "removed with brief 35"; rows for kept files are left alone.

## Files you OWN

- `frontend/src/app/modules/invoices/` (delete), `frontend/src/app/routes/index.tsx`, the menu/dashboard file that links
  Facturi, the locale entries only these screens use, `frontend/src/app/modules/legal/pages/DesprePage.tsx`
- `backend/app/src/features/invoices/` and `backend/app/src/features/anaf/` (delete), `backend/app/src/app.ts`, their
  tests, any config entry only they read (and its line in `.env.example`, by variable name)
- `frontend/e2e/fixtures.ts` and any spec that visits `/facturi`
- `README.md`, `docs/architecture.md`, `docs/images/shots.md`
- `corpus/wiki/invoicing.md`, `corpus/wiki/decisions.md`, `corpus/wiki/status.md`, `corpus/todos/unslop-the-ui.md`,
  `corpus/log.md`, this brief's outcome

## Files you must NOT touch

- `backend/app/src/db/migrations/` (the tables stay), any live database file, the selling screens' layout.

## Steps

1. Before shots of the About page at 1280x800 light and 390x844 dark.
2. Remove the frontend module, its route and every link to it; remove the backend features and their registration.
3. Run knip and the typecheck; remove what became dead, keep what something else still imports.
4. Remove the About page's two sections; check the page's rhythm.
5. Update the e2e fixtures, the docs and the wiki as the decisions say.
6. After shots of the About page, and a check that `/facturi` now lands on the not-found screen.

## Acceptance

- [ ] No source file outside `db/migrations` names the invoices or anaf features; `/facturi` shows the not-found
      screen; no menu or page links to it.
- [ ] The About page has no "Ce vindem" or "De ce Mercatus?" section and no gap where they were (before and after shots
      in the outcome).
- [ ] knip reports nothing new; `npm run check` exits 0; the e2e specs that touch the changed screens pass.
- [ ] The migrations folder is unchanged (`git diff --stat` shows no file under it).

## Owner steps

- After the pending database rename (status.md, step 8), `node cli.ts piataro all` from the vps-deploy checkout, since
  the server changes.

## Owner decisions

- Asked 2026-12-02 (owner): "remove our services and keep only the good selling part". Asked back by the controller
  the same day which part was meant; the owner's answer: "Invoices + About tiles". Keeping the tables, and removing
  every link and the two About sections whole, are the controller's calls.

## Outcome

Done 2026-12-02. Commits: the removal (42acd1c), the docs and wiki (1f1fc1f), the closeout.

- Deleted `frontend/src/app/modules/invoices/`, `backend/app/src/features/invoices/` and `features/anaf/`, with their
  tests, their registration in `app.ts` and `routes/index.tsx`, the `invoices` locale block in both languages, the
  `/facturi` entry in the e2e screens, the two `schema.ts` table types, and the three `conventions.json` lines that
  named them. The migrations folder is untouched (`git diff --stat` shows no file under it); the tables stay.
- No menu, dashboard or account link named Facturi: the screen was reached by URL only. `/facturi` now shows
  "Not Found" (checked in the browser).
- knip, before and after: one new finding, the `ErrorCard` barrel export (its only user was the invoices list); the
  barrel line is removed, the component stays for the pages that import it directly.
- About page: "Ce vindem" and "De ce Mercatus?" removed whole; no copy rewritten. Shots at 1280 x 800 light and
  390 x 844 (before and after, taken against a scratch API with `seed:samples`): "Misiunea noastră" is followed by the
  demo band with the same 48 px rhythm as before, and no gap is left.
- Docs: README, `docs/architecture.md`, `docs/images/shots.md`, `CLAUDE.md`; wiki: `invoicing.md` (dated removal note),
  `decisions.md` (2026-11-03 revisit), `status.md`, `ai-tells.md`, `user.md`; the unslop todo's DesprePage row is
  marked removed.
- Left alone: the Ajutor page's answer "Cum primesc factura?" (about a purchase receipt, not the generator); owner
  call whether that copy still holds.
- `npm run check` exits 0. The signed-out e2e specs (shell, overflow-390, About among the screens) pass; the
  signed-in ones need the dev account's password and were not run.
