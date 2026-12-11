# Task 51: Reword the Home claims and say "Resetează filtrele" everywhere

**Depends on:** nothing.
**Builder:** Sonnet: five locale strings, one default string, two button labels.
**Before you start:** run `brief-board guide` ([corpus/CLAUDE.md](../../CLAUDE.md)).

Filed 2026-12-11 from Owner calls 1 and 9 in [the AI-tells page](../../wiki/ai-tells.md), which
[brief 45](45-unslop-the-rest-of-the-ui-text-and-look.md) left for the owner.

## Context

Checked against the code on 2026-12-11.

- The Home page's subtitles claim what a demo with a few sample listings and one account cannot back
  (`frontend/public/locales/ro/common.json`): `home.heroSubtitle` (line 16) "Descoperă mii de active digitale
  verificate, de la software și grafică până la ebook și muzică de calitate."; `home.featuredSubtitle` (line 23) "Cele
  mai noi oportunități selectate pentru tine" (it is only the newest listings); `home.ctaSubtitle` (line 26) "Alătură-te
  celei mai active comunități din România. Postează primul tău anunț în mai puțin de 2 minute!". They render at
  `HomePage.tsx:60`, `:137` and `:175`.
- The undrawn category page repeats the "mii" claim: `categories.browseSubtitle` (`common.json:170`) and the same
  text as the default of `t(...)` at `CategoryIndexPage.tsx:32`.
- "Resetează filtre" is on `ResultsBand.tsx:214` and `:305`; "Resetează filtrele" is on `ListingGrid.tsx:58`. One action,
  two wordings.
- No e2e spec or test asserts any of these strings (grep of `frontend/e2e` and `frontend/src` for the Home
  subtitles, "Resetează", "mii" and "oportunități" finds only the lines above). `home.spec.ts` checks the hero's
  height (at most 340 px at 1280 wide) and a one-line `h1` at 390 wide; the new texts are shorter, so both hold.
- The English locale is dead (`lng: "ro"`, `ai-tells.md`, "English locale is dead"), so it is left alone.

## Decisions

All settled, none open.

The owner, 2026-12-11: the "go with recommended" of 2026-12-09 "covers words the board drew too; the approval was of
the look, not those words." Owner call 1's recommendation is "reword", Owner call 9's is "one form". The wording is
the one the AI-tells page proposed, no new copy:

| Key | New text |
|---|---|
| `home.heroSubtitle` | `Anunțuri cu active digitale, de la software și grafică la ebook și muzică.` |
| `home.featuredSubtitle` | `Cele mai noi anunțuri` |
| `home.ctaSubtitle` | `Postează primul tău anunț în mai puțin de 2 minute.` (the community sentence is cut, and the `!` goes with it) |
| `categories.browseSubtitle`, and the default at `CategoryIndexPage.tsx:32` | `Alege o categorie și răsfoiește anunțurile.` |

The last row has no wording in the AI-tells page, which says only "say what is there": the controller's text is the
plain description of the page, with the same verb form the Home page uses ("Postează").

`Resetează filtrele` (the definite form, the one `ListingGrid.tsx:58` has, and Romanian sentence case) replaces
`Resetează filtre` at both `ResultsBand.tsx` lines. Nothing else on Home, Category or the band changes; the "2 minute"
promise stays (the About page's "3 minute" is Owner call 2, not this brief).

## Steps

1. The four locale strings and the `CategoryIndexPage.tsx` default.
2. The two `ResultsBand.tsx` labels.
3. At close: `corpus/wiki/ai-tells.md` already records the answers to calls 1 and 9; change their "Answered" lines to
   say built, and add the closing `corpus/log.md` entry.

## Files you OWN

`frontend/public/locales/ro/common.json` (the four keys), `CategoryIndexPage.tsx`, `ResultsBand.tsx`, this brief,
`corpus/wiki/ai-tells.md` (calls 1 and 9 only), `corpus/log.md`, `corpus/wiki/status.md`.

## Acceptance

- [ ] `grep -rn "mii de\|oportunități\|celei mai active\|Resetează filtre\b" frontend/src frontend/public/locales/ro`
      finds nothing (the last pattern does not match "filtrele").
- [ ] Home hero, featured and call-to-action subtitles and the category page subtitle read as the table says, and the
      hero still ends by y 340 at 1280 wide.
- [ ] `npx playwright test e2e/home.spec.ts e2e/category.spec.ts e2e/filters.spec.ts e2e/screens.spec.ts` from
      `frontend` passes (the specs that cover these screens).
- [ ] Shots of Home and the category page at 390 and 1280, light and dark, show the new lines without wrapping the
      hero past its limit.
- [ ] `npm run check` exits 0; `bash corpus/lint.sh` exits 0.

## Owner steps

`node cli.ts piataro deploy` from vps-deploy (the page only).

## Outcome (2026-12-11)

Built in 8be64a6, Ready for deploy, with the wording of the table. One class added outside the listed files: at 1280 the
shorter hero line wrapped with `muzică.` alone on its second line, so its paragraph in `HomePage.tsx` takes `text-balance`,
as the title above it has. The hero keeps its height. `npm run check` exits 0 and the four specs pass.
