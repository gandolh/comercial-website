# The edit page cannot change the files

**Status:** promoted (brief 49: [the edit page changes the files](../briefs/todo/49-the-edit-page-changes-the-files.md), 2026-12-11)

Captured 2026-12-02, during brief 34's Sell walk.

The edit page (`frontend/src/app/modules/listings/pages/EditListingPage.tsx`) edits the details, the pictures, the
price, the bundle and the renewal, but not the downloadable files. A seller who uploaded the wrong file has to delete
the listing and post it again, which costs one of the week's 5 listings and, today, the listing's orders (see
[deleting-a-listing-deletes-its-orders.md](deleting-a-listing-deletes-its-orders.md)). The create wizard's files step
(`frontend/src/app/modules/create-listing/steps/AssetUploadStep.tsx`) already does the job; a brief would place it on
the edit page, with a rule for files buyers already downloaded.
