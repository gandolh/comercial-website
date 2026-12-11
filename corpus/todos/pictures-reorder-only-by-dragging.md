# Pictures reorder only by dragging

**Status:** promoted

Captured 2026-12-02, during brief 34's keyboard pass on the create wizard and the edit page.

The preview pictures change order only by drag and drop (`frontend/src/app/modules/listings/components/ImageThumbnail.tsx`
is `draggable`, `ImageGalleryEditor.tsx:108` takes the drop). A keyboard or screen-reader user can add, delete and set
the cover picture (each button is named, brief 34), but cannot move a picture. Setting the cover covers the most common
need. A fix adds "move earlier" and "move later" buttons to each picture, with the new place announced, and keeps
dragging for the mouse.

Promoted 2026-12-11 to [brief 43](../briefs/todo/43-pictures-move-earlier-or-later-by-button.md).
