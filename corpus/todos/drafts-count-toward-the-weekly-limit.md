# Drafts count toward the weekly limit

**Status:** promoted

Promoted 2026-12-09 to [brief 37](../briefs/done/37-only-published-listings-count-toward-the-weekly-limit.md).

Captured 2026-12-02, during brief 34's Sell walk, where the demo account ran out of its 5 listings a week after a few
unfinished drafts.

`countWeeklyListings` (`backend/app/src/db/listings-store.ts:443`) counts every listing the user created in the last 7
days, drafts included, and the publish route checks it with the draft itself in the count
(`backend/app/src/features/listings/routes.ts:410`). Two effects follow from the code: abandoned drafts use up the
week's listings, and with 4 listings created that week a fifth draft is refused at publish, so the wizard can publish
at most 4 a week, not the 5 that `corpus/wiki/business-rules.md` states.

A fix counts only published listings, without the one being published, or counts every listing but checks the limit
when the draft is made. Which one is the business rule's call, so it is a small brief with a route test for the fifth
listing.
