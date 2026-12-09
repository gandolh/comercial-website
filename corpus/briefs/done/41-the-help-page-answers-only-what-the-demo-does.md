# Task 41: The help page answers only what the demo does

**Depends on:** 38 (Comenzile mele in the account menu) and 40 (the listing page's download saves the file).
**Builder:** Sonnet: one copy file and one small Playwright spec.
**Before you start:** run `brief-board guide` ([corpus/CLAUDE.md](../../CLAUDE.md)).

Filed 2026-12-09 from the todo [the help page promises what the demo lacks](../../todos/the-help-page-promises-what-the-demo-lacks.md).
After this brief Ajutor lists only questions a visitor to the demo can act on, and its download answer points at
Comenzile mele.

## Context

Checked against the code on 2026-12-09.

- [`AjutorPage.tsx`](../../../frontend/src/app/modules/legal/pages/AjutorPage.tsx) holds its questions in `FAQ_ITEMS`.
  Four describe features the demo lacks: "Cum îmi creez un cont?" (a „Înregistrare" button; sign-up closed with brief
  05), "Am uitat parola. Ce fac?" (a link and a reset email the sign-in page lacks), "Ce metode de plată acceptați?"
  (cards and bank transfer; payments are simulated) and "Ce fac dacă un fișier descărcat conține malware?" (promises a
  refund; nothing is charged).
- "Cum descarc un activ achiziționat?" points at a purchase history that does not exist. Today the download button is on
  the listing page (brief 40 fixed it) and every order is in Comenzile mele, in the account menu
  ([`Navbar.tsx`](../../../frontend/src/core/components/layout/Navbar.tsx)).
- Every section keeps at least one question after the removals, so no heading goes. Nothing links to a question: the
  page's anchors are the section ids (`cont`, `anunturi`, `cumparare`, `plati`, `siguranta`), all kept. No test, doc or
  locale file quotes the removed questions (grepped `frontend/`, `docs/`).
- No e2e spec covers the help page; `rename.spec.ts` only loads it.

## Decisions

All settled, none open.

The owner's call (2026-12-09): rewrite the download answer to point at Comenzile mele in the account menu, and drop the
other four.

The controller's calls (2026-12-09), quoted:

- "Remove four questions with their answers: 'Cum îmi creez un cont?', 'Am uitat parola. Ce fac?', 'Ce metode de plată
  acceptați?', 'Ce fac dacă un fișier descărcat conține malware?'."
- "'Cum descarc un activ achiziționat?' keeps its question. Its answer becomes exactly: 'După achiziție, butonul de
  descărcare apare pe pagina anunțului. Toate comenzile tale, cu fișierele lor, sunt și în Comenzile mele, din meniul
  contului.'"
- "Keep the other questions and their order. No other copy changes."

## Steps

1. Add `frontend/e2e/help.spec.ts`: on `/ajutor`, no question contains "Înregistrare" or "Am uitat parola", none asks
   about payment methods or malware, and the download answer (open its accordion item) names "Comenzile mele". See it
   fail on today's page.
2. Edit `AjutorPage.tsx`: remove the four questions, replace the download answer.
3. Run the spec on a scratch stack, then `npm run check` once.

## Files you OWN

`frontend/src/app/modules/legal/pages/AjutorPage.tsx`, `frontend/e2e/help.spec.ts`, this brief, the todo, `corpus/log.md`,
`corpus/wiki/status.md`.

## Acceptance

- `/ajutor` lists 12 questions in the five sections, in today's order, none of the four removed.
- The download answer reads exactly as the decision says.
- `help.spec.ts` fails on today's page and passes after.
- `npm run check` exits 0; `bash corpus/lint.sh` exits 0.

## Owner steps

Frontend only: `node cli.ts piataro deploy` from vps-deploy.

## Outcome

Done 2026-12-09. Ajutor lists 12 questions in five sections; the four removed questions are gone and the download
answer reads as decided. `frontend/e2e/help.spec.ts` failed on the old page and passes now. Frontend only; ready for
deploy with `node cli.ts piataro deploy`.
