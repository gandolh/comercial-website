# An unbought paid listing still offers Download

**Status:** open

Captured 2026-12-11, by brief 44's builder (seen on mock listing `2000…0005` with the demo account, which has not
bought it). The pricing card on `ListingDetailPage.tsx` shows an active "Descarcă asset" button next to the paywall
and the locked file row, so the page offers a download the buyer has not paid for. Not checked: whether the server
refuses that download (the listing's files route should answer 403 for a non-buyer) or hands the file over. A fix
starts by checking the server; the button then hides or turns into the buy action until the listing is bought.
