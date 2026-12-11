# The listing page reads out of order

**Status:** promoted

Promoted 2026-12-11 to [brief 44](../briefs/done/44-the-listing-page-reads-in-the-order-it-looks.md).

Captured 2026-12-02, during brief 33's keyboard walk.

The listing page (`frontend/src/app/modules/listings/pages/ListingDetailPage.tsx`) lays out two columns from a DOM that
holds the gallery, the description, the paywall and the files first, and the pricing card (the `h1` title, the price,
Download, Contact) and the seller card second. Below 1000 px the columns become `contents` and CSS `order` moves the
pricing card up under the gallery.

- At 390 px, Tab goes from the gallery's thumbnails down to the paywall's "Cumpără pentru … RON" button, then back up
  to the favourite button and the pricing card.
- At both widths a screen reader hears the description, the paywall and the file list before the page's `h1`.

Fixing it means a new source order for the page's grid (the pricing card first in the DOM, the desktop columns placed
with grid areas), which is a layout change, not a label or a class. Brief 33 left it here, as its bounded-fix rule
says.
