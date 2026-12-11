# Task 43: Pictures move earlier or later by button

**Depends on:** 34 (the named picture buttons in the gallery editor).
**Builder:** Sonnet: one small component change, one pure helper with a test, one Playwright spec.
**Before you start:** run `brief-board guide` ([corpus/CLAUDE.md](../../CLAUDE.md)).

Filed 2026-12-11 from the todo [pictures reorder only by dragging](../../todos/pictures-reorder-only-by-dragging.md).
After this brief a keyboard or screen-reader user can move a picture, in the create wizard and on the edit page.

## Context

Checked against the code on 2026-12-11.

- [`ImageThumbnail.tsx`](../../../frontend/src/app/modules/listings/components/ImageThumbnail.tsx) is `draggable` and
  [`ImageGalleryEditor.tsx`](../../../frontend/src/app/modules/listings/components/ImageGalleryEditor.tsx) takes the
  drop (`handleReorder`). The buttons it has are "Setează copertă" and "Șterge poza N" (named by brief 34).
- Both [`CreateListingWizard.tsx`](../../../frontend/src/app/modules/create-listing/components/CreateListingWizard.tsx)
  and [`EditListingPage.tsx`](../../../frontend/src/app/modules/listings/pages/EditListingPage.tsx) render the editor
  through `PhotosStep`, so one change covers both.
- The save path is `reorderImages(ids)`, the same call the drop and "Setează copertă" make.
- The frontend has no DOM test library (no jsdom, no Testing Library), so the order logic is a pure helper under
  vitest and the component behaviour is covered by Playwright.

## Decisions

All settled, none open.

The controller's calls (2026-12-11), quoted:

- "Each picture gets „Mută mai devreme” and „Mută mai târziu” buttons, named with the picture's position. The first has
  no earlier, the last no later (not rendered)."
- "After a move the new place is announced in a polite live region in the gallery editor (the app has no shared one),
  and focus stays on the moved picture's same button, or its other one if that vanished."
- "Dragging stays for the mouse; the buttons write the same state and take the same save path."
- Already ruled on 2026-12-09: "pictures move by move earlier/later buttons, announced".

Builder's calls: icons `arrow_back` / `arrow_forward` from the Material Symbols set the editor already uses, in the
same round 32 px buttons as "Șterge"; the other thumbnail buttons are not 44 px, so these match them.

## Steps

1. Add `listings/lib/move-image.ts` (`moveImage(images, id, step)`, null when out of range) and its vitest file.
2. `ImageThumbnail`: take `count` and `onMove`; render the two buttons, labelled `Mută mai devreme: poza N` and
   `Mută mai târziu: poza N`.
3. `ImageGalleryEditor`: `handleMove` using the helper, the same `reorderImages` save and error toast, a
   `role="status"` `sr-only` line ("Poza a fost mutată pe locul N din M."), and focus restored after the move.
4. `e2e/reorder-pictures.spec.ts`: keyboard walk on the edit page with three pictures, the no-earlier/no-later check,
   and two gallery shots (1280x800 light, 390x844 dark).

## Files you OWN

`frontend/src/app/modules/listings/lib/`, `components/ImageThumbnail.tsx`, `components/ImageGalleryEditor.tsx`,
`frontend/e2e/reorder-pictures.spec.ts`, this brief, the todo, `corpus/log.md`, `corpus/wiki/status.md`.

## Acceptance

- Tab to a picture's "later" button and press Enter: the order changes, the status line says where it went, focus stays
  on that picture's button, and the order survives a reload.
- The first picture has no earlier button, the last no later button.
- `npm run check` exits 0; `bash corpus/lint.sh` exits 0.

## Owner steps

`node cli.ts piataro deploy` from vps-deploy (frontend only).

## Outcome

Done 2026-12-11. Each picture in the gallery editor has "Mută mai devreme: poza N" and "Mută mai târziu: poza N"
buttons (the first has no earlier, the last no later). A move saves through the same `reorderImages` call as the drop,
sets a polite `sr-only` status line ("Poza a fost mutată pe locul N din M.") and keeps focus on the moved picture's
same button, or its other one when that vanished. `moveImage` is a pure helper with a vitest file. Deviation: the
repo has no DOM test library, so the component behaviour is covered by `e2e/reorder-pictures.spec.ts` (keyboard walk on
the edit page with three pictures, order saved across a reload, the bounds, two shots) instead of a component test;
the wizard shares the editor through `PhotosStep`. Frontend only: `node cli.ts piataro deploy`.
