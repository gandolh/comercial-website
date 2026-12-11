# Task 45: Unslop the rest of the UI text and look

**Depends on:** none.
**Builder:** Sonnet: mechanical text, class and email edits across about 25 files.
**Before you start:** run `brief-board guide` ([corpus/CLAUDE.md](../../CLAUDE.md)).

Filed 2026-12-11 from the todo [unslop Mercatus's text and look](../../todos/unslop-the-ui.md), whose findings and
reasons are on [the AI-tells page](../../wiki/ai-tells.md). Briefs 33 and 34 took the rows marked "Promoted"; this one
takes every row left, plus the Owner calls the owner settled.

## Context

Checked against the code on 2026-12-11.

- Still open words: the tab title (`frontend/index.html:8`), `Trimite Mesaj`, `Anunțuri Similare`, the filter names
  and sort labels in title case (`ResultsBand.tsx`, `filterModel.ts`, the `license` and `format` locale keys,
  `ListingGrid.tsx:58`), the two dashes in `DesprePage.tsx:18-19`, and the emails (an English verification mail,
  `—`, English-style quotes, straight closing quotes).
- Still open look: the icon tile on `StatCard`, the round icon badges and the tinted box on the settings page, the
  odd `ProfileSection` style, grey `shadow-sm`/`shadow-md`, `rounded-3xl` on the public profile, the icon over each
  contact title, and the retired blue `#0056D2` and Inter in the emails.
- Already gone or changed, so skipped: the About page's feature rows and tiles (brief 35); the settings page's
  `Contactează echipa` is a link to the contact page and works; `Raportează anunțul` is a working `mailto` link
  (`ListingDetailPage.tsx:373`), so Owner call 8 no longer applies.

## Decisions

All settled, none open.

Owner, 2026-12-09: "Go with recommended for all of them." Applied by the page's recommendation on each open call:

- Call 2 (About voice): cut: done by brief 35.
- Call 3 (category names), 5 (`Descarcă asset`), 7 (card edge and shadow): keep.
- Call 4: one verb, `Conectează-te`, for the sign-in actions (`Autentifică-te` goes); the nav's `Conectare` is drawn and
  stays.
- Call 6 (English text shown raw): its own brief, not this one.
- Call 8: no longer applies (both controls work).
- Call 1 (marketing claims on the drawn Home text) and call 9 (`Resetează Filtre` against `Filtrele`, both drawn):
  the board's copy is an approved look, so they stay owner calls and are listed in the outcome. Only the case of
  `Resetează Filtre`/`Filtrele` changes, as the todo says.
- The emails take the identity's colours: link and button `#9a2617`, heading `#2d1026`, ground `#f1ece2`, a serif
  stack (Georgia).

## Steps

1. Words: the open rows above, with `ro` and `en` locale keys in step and the e2e specs that find the old names
   (`filters.spec.ts`, the sign-in button name in four specs).
2. Look: the settings and dashboard markup, then the emails' words and colours, with the emails' tests moving with
   their strings.
3. Prettier and `eslint --fix` on touched files; the touched tests; the full check once.
4. Before/after shots of the dashboard and settings screens at 1280x800 light and 390x844 dark.

## Files you OWN

The files above, this brief, the todo, `corpus/log.md`, `corpus/wiki/status.md`.

## Acceptance

- Each changed row reads as the todo's Proposed column.
- `npm run check` exits 0; `bash corpus/lint.sh` exits 0.
- Shots as in step 4, looked at.

## Owner steps

`node cli.ts piataro all` from vps-deploy (the client and the emails change).

## Outcome

Done 2026-12-11. Words: the tab title, `Trimite mesaj`, `Anunțuri similare`, the filter names, sort labels and
`Autor verificat` in sentence case, `Resetează filtre/filtrele` in sentence case, the two dashes on the About page, and
`Conectează-te` as the one sign-in verb (four e2e specs and `filters.spec.ts` moved). Look: the stat tiles, settings
badges and tinted box are gone, `ProfileSection` matches the other sections, grey shadows became `shadow-card`,
`rounded-3xl` became `rounded-2xl` on the public profile, the contact cards lost their icons. Emails: Romanian
verification mail, `„…”` quotes, no `—`, the identity's colours and Georgia. `lib/email.test.ts` gained two tests that
failed on the old emails. Left as owner calls: the Home marketing claims (call 1, drawn copy) and whether `Resetează
filtre` and `Resetează filtrele` should be one wording (call 9, both drawn). Call 6 (English errors shown raw) needs
its own brief. Before/after shots were taken and looked at. Owner step: `node cli.ts piataro all`.
