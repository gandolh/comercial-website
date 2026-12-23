------------------------------- MODULE Orders -------------------------------
(***************************************************************************)
(* One listing, one buyer with up to three tabs, and the listing's seller. *)
(* The buyer presses Buy, the server keeps an order and sends them to a    *)
(* payment page, and the paid order is their right to the files. The       *)
(* seller's share is counted on the same row. The listing can be a bundle  *)
(* of the seller's other listings, and the order then opens those too.     *)
(*                                                                         *)
(* One action is what the server does until it waits for something outside *)
(* the process: the payment provider, the disk, the next request. SQL is   *)
(* no such wait. better-sqlite3 answers at once and Kysely's promises      *)
(* resolve in the same turn of the event loop, so the statements of a      *)
(* handler run together, and no request on another connection gets in.     *)
(* POST /orders doesn't lean on that: it is one transaction that takes the *)
(* write lock before it reads.                                             *)
(***************************************************************************)
EXTENDS Naturals, Sequences, FiniteSets

CONSTANTS
  Tabs,       \* the buyer's tabs
  Presses,    \* how often Buy is pressed, in all tabs together
  Prices,     \* the listing costs 1 at first, and the seller raises it by 1 up to this
  Requests,   \* the seller's payout requests, each with an id of its own
  Files,      \* how many files the listing has at the start
  Seller,     \* what the seller and the clock may do: "pause", "expire", "delete", "drop a file", "edit the bundle",
              \* "delete a child"
  Children,   \* the seller's other listings, which the listing can hold as a bundle. {}: it is no bundle
  CheckoutsFail, \* TRUE: createCheckout can fail
  (* What the code does. The value of today is marked. *)
  PostOrders, \* "one turn": POST /orders reads the listing, finds the order and writes it with the bundle's listings,
              \* in one transaction (the code today). "steps": something waits between the three. "listings after": the
              \* order in one go, and the bundle's listings in the next
  MarkPaid,   \* "one turn": mark-paid reads the order and writes it in one go (the code today). "steps"
  Payout,     \* "one turn": the balance and the payout, one transaction (the code today). "steps"
  OnFailure,  \* "any fails": a failed checkout sets the order to failed, by its id alone
              \* "waiting fails": only an order that still waits. "stays": the order goes on waiting (the code today)
  FailedCanBePaid, \* TRUE: mark-paid takes a failed order too (the code today)
  Reprices,   \* TRUE: a waiting order takes the listing's price (the code today, brief 68)
  Opens,      \* what a paid order of a bundle opens. "its own list": the listings written with the order (the code
              \* today). "the bundle's list": what the bundle holds now, and a sold bundle's list then only grows
  PressAgain, \* another press on a waiting order. "adds" what the bundle holds now to the order's list and takes
              \* nothing away (the code today). "replaces" the list. "keeps" it
  DeleteHides, \* TRUE: a listing with an order is hidden, not deleted (the code today, brief 39)
  LastFile    \* what keeps the last file, and how: "active": an active listing, checked before the file leaves
              \* the disk and the row goes after it. "paid": also a listing with a paid order, checked the same
              \* way. "ordered": also a listing with any order, the row goes in the turn of the check, and a
              \* listing without a file is not activated (the code today)

VARIABLES
  price,    \* the listing's price
  listing,  \* "on", "paused", "expired", "hidden" (deleted_at is set) or "gone" (no row)
  files,    \* rows in listing_assets
  dropping, \* deletes of a file that passed the check and have not deleted the row
  rows,     \* the bundle's rows in bundle_items
  isBundle, \* the listing's is_bundle
  child,    \* [Children -> "on", "hidden" or "gone", as for the listing]
  orders,   \* the rows in orders, oldest first
  tab,      \* [Tabs -> where the tab's request or page is, and what it has read]
  pressed,  \* how often Buy was pressed
  request   \* [Requests -> where the payout request is, and the balance it has read]

bundle == <<rows, isBundle, child>>
vars == <<price, listing, files, dropping, bundle, orders, tab, pressed, request>>
shop == <<price, listing, files, dropping, bundle>>

(* What the bundle sells now, and what its page shows: getBundleChildren(). *)
Sold == IF isBundle THEN {c \in rows : child[c] = "on"} ELSE {}

(* An order as POST /orders inserts it, with its rows in order_items as items. asked, charged, everPaid, inPayouts,
   covered, shown and paidFor are not columns: what the payment page asks, whether the buyer paid there, whether the
   row was ever paid, how many payouts held it, the share they paid, what the bundle sold at each press on this order,
   and at the press whose payment page was paid. *)
NewOrder(amount) ==
  [status |-> "pending", amount |-> amount, share |-> 0,
   items |-> IF PostOrders = "listings after" THEN {} ELSE Sold, shown |-> Sold, paidFor |-> {},
   asked |-> 0, charged |-> FALSE, everPaid |-> FALSE, inPayouts |-> 0, covered |-> 0]

OnListingPage == [at |-> "listing page", price |-> 0, order |-> 0, amount |-> 0, sold |-> {}]

Init ==
  /\ price = 1
  /\ listing = "on"
  /\ files = Files
  /\ dropping = 0
  /\ rows \in SUBSET Children
  /\ isBundle = (rows # {})
  /\ child = [c \in Children |-> "on"]
  /\ orders = <<>>
  /\ tab = [t \in Tabs |-> OnListingPage]
  /\ pressed = 0
  /\ request = [r \in Requests |-> [at |-> "ready", for |-> {}, amount |-> 0]]

Ids == 1..Len(orders)
Active == listing \in {"on", "expired"}   \* listings.active
(* POST /orders asks for an active listing inside its 30 days. On an expired one, a buyer who paid is told so and
   nothing changes, so that is no step. *)
Buyable == listing = "on"
RowExists == listing # "gone"
WithStatus(s) == {o \in Ids : orders[o].status = s}

----------------------------------------------------------------------------
(* POST /orders, orders/routes.ts *)

WrittenBy(o, amount) ==
  [at |-> IF PostOrders = "listings after" THEN "order written" ELSE "asking",
   price |-> amount, order |-> o, amount |-> 0, sold |-> Sold]

InsertOrder(t, amount) ==
  /\ orders' = Append(orders, NewOrder(amount))
  /\ tab' = [tab EXCEPT ![t] = WrittenBy(Len(orders) + 1, amount)]

AfterAnotherPress(items) ==
  CASE PostOrders = "listings after" \/ PressAgain = "keeps" -> items
    [] PressAgain = "adds" -> items \cup Sold
    [] PressAgain = "replaces" -> Sold

(* A waiting order takes the listing's price, by its id alone, and the listings the bundle holds now. *)
RepriceOrder(t, o, amount) ==
  /\ orders' = [orders EXCEPT ![o].amount = IF Reprices THEN amount ELSE @,
                              ![o].items = AfterAnotherPress(@),
                              ![o].shown = @ \cup Sold]
  /\ tab' = [tab EXCEPT ![t] = WrittenBy(o, amount)]

(* The broken variant: the order was written, and its listings follow. *)
WriteListings(t) ==
  /\ tab[t].at = "order written"
  /\ orders' = [orders EXCEPT ![tab[t].order].items = @ \cup Sold]
  /\ tab' = [tab EXCEPT ![t].at = "asking"]
  /\ UNCHANGED <<shop, pressed, request>>

(* The newest waiting or paid order is taken. created_at has whole seconds, so any of them can be the newest.
   A paid one ends the request: "already paid". *)
Live == WithStatus("pending") \cup WithStatus("paid")

PressBuy(t) ==
  /\ PostOrders \in {"one turn", "listings after"}
  /\ tab[t].at = "listing page"
  /\ pressed < Presses
  /\ Buyable
  /\ pressed' = pressed + 1
  /\ IF Live = {} THEN InsertOrder(t, price)
     ELSE \E o \in Live : IF orders[o].status = "paid" THEN UNCHANGED <<orders, tab>> ELSE RepriceOrder(t, o, price)
  /\ UNCHANGED <<shop, request>>

(* The broken variant, in three steps. The first: the listing, its price and whether it is active. *)
ReadListing(t) ==
  /\ PostOrders = "steps"
  /\ tab[t].at = "listing page"
  /\ pressed < Presses
  /\ Buyable
  /\ pressed' = pressed + 1
  /\ tab' = [tab EXCEPT ![t] = [OnListingPage EXCEPT !.at = "listing read", !.price = price]]
  /\ UNCHANGED <<shop, orders, request>>

FindOrder(t) ==
  /\ tab[t].at = "listing read"
  /\ IF Live = {} THEN tab' = [tab EXCEPT ![t].at = "order read"]
     ELSE \E o \in Live :
            tab' = [tab EXCEPT ![t] = IF orders[o].status = "paid"
                                      THEN OnListingPage
                                      ELSE [@ EXCEPT !.at = "order read", !.order = o]]
  /\ UNCHANGED <<shop, orders, pressed, request>>

(* An insert for a listing that is gone fails on the foreign key. *)
WriteOrder(t) ==
  /\ tab[t].at = "order read"
  /\ IF tab[t].order # 0 THEN RepriceOrder(t, tab[t].order, tab[t].price)
     ELSE IF RowExists THEN InsertOrder(t, tab[t].price)
     ELSE tab' = [tab EXCEPT ![t] = OnListingPage] /\ UNCHANGED orders
  /\ UNCHANGED <<shop, pressed, request>>

(* createCheckout answers. An order has one payment page (`fake_ref_<order id>`), which asks for the
   amount it was given last. *)
CheckoutAnswers(t) ==
  /\ tab[t].at = "asking"
  /\ orders' = [orders EXCEPT ![tab[t].order].asked = tab[t].price]
  /\ tab' = [tab EXCEPT ![t].at = "payment page"]
  /\ UNCHANGED <<shop, pressed, request>>

(* createCheckout throws: the order is written, and the buyer reads that something went wrong. Today nothing else
   changes. *)
CheckoutFails(t) ==
  LET o == tab[t].order
  IN /\ CheckoutsFail
     /\ tab[t].at = "asking"
     /\ orders' = IF OnFailure = "any fails" \/ (OnFailure = "waiting fails" /\ orders[o].status = "pending")
                  THEN [orders EXCEPT ![o].status = "failed"]
                  ELSE orders
     /\ tab' = [tab EXCEPT ![t] = OnListingPage]
     /\ UNCHANGED <<shop, pressed, request>>

(* The buyer goes back to the listing without paying. *)
LeavePaymentPage(t) ==
  /\ tab[t].at = "payment page"
  /\ tab' = [tab EXCEPT ![t] = OnListingPage]
  /\ UNCHANGED <<shop, orders, pressed, request>>

----------------------------------------------------------------------------
(* The buyer pays, and the page they return to calls POST /orders/:id/mark-paid. "Already paid" when it is: the
   payment page takes no second payment. *)

(* The broken variant, in two steps. The first: the order is read. *)
ReadPayment(t) ==
  LET o == tab[t].order
  IN /\ MarkPaid = "steps"
     /\ tab[t].at = "payment page"
     /\ RowExists
     /\ IF orders[o].status = "paid"
        THEN tab' = [tab EXCEPT ![t] = OnListingPage] /\ UNCHANGED orders
        ELSE /\ tab' = [tab EXCEPT ![t].at = "paying", ![t].amount = orders[o].amount]
             /\ orders' = [orders EXCEPT ![o].charged = TRUE]
     /\ UNCHANGED <<shop, pressed, request>>

(* The buyer has paid on tab t's page, for what the bundle sold when they pressed Buy there. The row says so, with the
   fee and the seller's share of the amount that was read, unless mark-paid refuses a failed order. *)
WriteIfTaken(t, o, amount) ==
  orders' = IF orders[o].status = "failed" /\ ~FailedCanBePaid
            THEN [orders EXCEPT ![o].charged = TRUE]
            ELSE [orders EXCEPT ![o].charged = TRUE, ![o].status = "paid", ![o].share = amount, ![o].everPaid = TRUE,
                                ![o].paidFor = tab[t].sold]

WritePaid(t) ==
  LET o == tab[t].order
  IN /\ tab[t].at = "paying"
     /\ WriteIfTaken(t, o, tab[t].amount)
     /\ tab' = [tab EXCEPT ![t] = OnListingPage]
     /\ UNCHANGED <<shop, pressed, request>>

Pay(t) ==
  LET o == tab[t].order
  IN /\ MarkPaid = "one turn"
     /\ tab[t].at = "payment page"
     /\ RowExists
     /\ IF orders[o].status = "paid" THEN UNCHANGED orders ELSE WriteIfTaken(t, o, orders[o].amount)
     /\ tab' = [tab EXCEPT ![t] = OnListingPage]
     /\ UNCHANGED <<shop, pressed, request>>

----------------------------------------------------------------------------
(* POST /me/payouts, payouts/routes.ts. A share is written here as the amount it is counted from. A repeated
   request id gives the first answer again and changes nothing, so it is no step. *)

RECURSIVE Sum(_, _)
Sum(field, ids) ==
  IF ids = {} THEN 0 ELSE LET o == CHOOSE x \in ids : TRUE IN orders[o][field] + Sum(field, ids \ {o})

PaidOut == LET RECURSIVE Total(_)
               Total(rs) == IF rs = {} THEN 0
                            ELSE LET r == CHOOSE x \in rs : TRUE IN request[r].amount + Total(rs \ {r})
           IN Total({r \in Requests : request[r].at = "paid out"})

(* balanceOf(): the shares of the paid orders, less what was paid out. *)
Earned == Sum("share", WithStatus("paid"))
NotCovered == {o \in WithStatus("paid") : orders[o].share # orders[o].covered}

PayOutFor(ids) ==
  orders' = [o \in Ids |-> IF o \in ids
                           THEN [orders[o] EXCEPT !.inPayouts = @ + 1, !.covered = orders[o].share]
                           ELSE orders[o]]

RequestPayout(r) ==
  /\ Payout = "one turn"
  /\ request[r].at = "ready"
  /\ Earned > PaidOut
  /\ request' = [request EXCEPT ![r] = [at |-> "paid out", for |-> NotCovered, amount |-> Earned - PaidOut]]
  /\ PayOutFor(NotCovered)
  /\ UNCHANGED <<shop, tab, pressed>>

(* The broken variant: something waits between the balance and the payout. *)
ReadBalance(r) ==
  /\ Payout = "steps"
  /\ request[r].at = "ready"
  /\ Earned > PaidOut
  /\ request' = [request EXCEPT ![r] = [at |-> "balance read", for |-> NotCovered, amount |-> Earned - PaidOut]]
  /\ UNCHANGED <<shop, orders, tab, pressed>>

InsertPayout(r) ==
  /\ request[r].at = "balance read"
  /\ request' = [request EXCEPT ![r].at = "paid out"]
  /\ PayOutFor(request[r].for)
  /\ UNCHANGED <<shop, tab, pressed>>

----------------------------------------------------------------------------
(* The seller and the clock *)

(* PATCH /listings/:id *)
SetPrice ==
  /\ price < Prices
  /\ listing \notin {"hidden", "gone"}
  /\ price' = price + 1
  /\ UNCHANGED <<listing, files, dropping, bundle, orders, tab, pressed, request>>

(* POST /listings/:id/deactivate and /activate, which asks a published listing for its date and a file *)
Pause ==
  /\ "pause" \in Seller
  /\ listing = "on"
  /\ listing' = "paused"
  /\ UNCHANGED <<price, files, dropping, bundle, orders, tab, pressed, request>>

Activate ==
  /\ listing = "paused"
  /\ LastFile = "ordered" => files > 0
  /\ listing' = "on"
  /\ UNCHANGED <<price, files, dropping, bundle, orders, tab, pressed, request>>

(* expires_at passes. The listing stays active. *)
Expire ==
  /\ "expire" \in Seller
  /\ listing = "on"
  /\ listing' = "expired"
  /\ UNCHANGED <<price, files, dropping, bundle, orders, tab, pressed, request>>

(* DELETE /listings/:id, deleteOrHide(): one transaction. *)
DeleteOrHide ==
  /\ "delete" \in Seller
  /\ listing \in {"on", "paused", "expired"}
  /\ listing' = IF DeleteHides /\ orders # <<>> THEN "hidden" ELSE "gone"
  /\ UNCHANGED <<price, files, dropping, bundle, orders, tab, pressed, request>>

LastFileMayGo ==
  /\ ~Active
  /\ LastFile = "paid" => WithStatus("paid") = {}
  /\ LastFile = "ordered" => orders = <<>>

(* DELETE /listings/:id/assets/:asset_id, assets/routes.ts. The other two values of LastFile: the check, then the file
   leaves the disk, then the row. *)
CheckLastFile ==
  /\ "drop a file" \in Seller
  /\ LastFile # "ordered"
  /\ listing \in {"on", "paused", "expired"}
  /\ files > dropping
  /\ files = 1 => LastFileMayGo
  /\ dropping' = dropping + 1
  /\ UNCHANGED <<price, listing, files, bundle, orders, tab, pressed, request>>

DeleteAsset ==
  /\ dropping > 0
  /\ files' = files - 1
  /\ dropping' = dropping - 1
  /\ UNCHANGED <<price, listing, bundle, orders, tab, pressed, request>>

(* The code today: the row goes in the turn of the check, in one statement. The file leaves the disk after it. *)
CheckAndDeleteAsset ==
  /\ "drop a file" \in Seller
  /\ LastFile = "ordered"
  /\ listing \in {"on", "paused", "expired"}
  /\ files > 0
  /\ files = 1 => LastFileMayGo
  /\ files' = files - 1
  /\ UNCHANGED <<price, listing, dropping, bundle, orders, tab, pressed, request>>

(* POST /listings/:id/bundle-items, setBundleItems(): the listings that stay on sale, or none, which turns the bundle
   off. *)
EditBundle(list) ==
  LET onlyGrows == Opens = "the bundle's list" /\ WithStatus("paid") # {}
      shown == {c \in rows : child[c] = "on"}
  IN /\ "edit the bundle" \in Seller
     /\ listing \in {"on", "paused", "expired"}
     /\ list \subseteq {c \in Children : child[c] = "on"}
     /\ onlyGrows /\ list # {} => shown \subseteq list
     /\ rows' = IF ~onlyGrows THEN list ELSE rows \cup list
     /\ isBundle' = (list # {})
     /\ UNCHANGED <<price, listing, files, dropping, child, orders, tab, pressed, request>>

(* wasOrdered() of a child. *)
ChildWasOrdered(c) ==
  IF Opens = "its own list" THEN \E o \in Ids : c \in orders[o].items ELSE c \in rows /\ orders # <<>>

(* DELETE /listings/:id of a child. Its row in bundle_items goes with the listing, and stays with a hidden one. Dropping
   its last file asks the same wasOrdered(). *)
DeleteChild(c) ==
  /\ "delete a child" \in Seller
  /\ child[c] = "on"
  /\ child' = [child EXCEPT ![c] = IF ChildWasOrdered(c) THEN "hidden" ELSE "gone"]
  /\ rows' = IF ChildWasOrdered(c) THEN rows ELSE rows \ {c}
  /\ UNCHANGED <<price, listing, files, dropping, isBundle, orders, tab, pressed, request>>

----------------------------------------------------------------------------
(* Nothing is on its way: the end, if nobody does anything more. *)
Rest ==
  /\ \A t \in Tabs : tab[t].at \in {"listing page", "payment page"}
  /\ \A r \in Requests : request[r].at # "balance read"
  /\ dropping = 0
  /\ UNCHANGED vars

Next ==
  \/ \E t \in Tabs :
       \/ ReadListing(t)
       \/ FindOrder(t)
       \/ WriteOrder(t)
       \/ PressBuy(t)
       \/ WriteListings(t)
       \/ CheckoutAnswers(t)
       \/ CheckoutFails(t)
       \/ LeavePaymentPage(t)
       \/ ReadPayment(t)
       \/ WritePaid(t)
       \/ Pay(t)
  \/ \E r \in Requests : RequestPayout(r) \/ ReadBalance(r) \/ InsertPayout(r)
  \/ SetPrice
  \/ Pause
  \/ Activate
  \/ Expire
  \/ DeleteOrHide
  \/ CheckLastFile
  \/ DeleteAsset
  \/ CheckAndDeleteAsset
  \/ \E list \in SUBSET Children : EditBundle(list)
  \/ \E c \in Children : DeleteChild(c)
  \/ Rest

Spec == Init /\ [][Next]_vars

----------------------------------------------------------------------------
(* The rules *)

(* A paid order stays paid, and its row stays. *)
PaidStaysPaid == \A o \in Ids : orders[o].everPaid => orders[o].status = "paid" /\ RowExists

(* A buyer who paid can download: canDownloadListing() says yes, and there is a file. *)
BuyerCanDownload ==
  \A o \in Ids :
    orders[o].charged /\ (\A t \in Tabs : ~(tab[t].at = "paying" /\ tab[t].order = o))
      => WithStatus("paid") # {} /\ RowExists /\ files > 0

(* What a paid order of a bundle opens: hasBundlePurchaseForChild(). *)
Opened ==
  UNION {IF Opens = "its own list" THEN orders[o].items ELSE rows : o \in WithStatus("paid")}

(* A buyer who paid for a bundle has every listing it held when they pressed Buy, and none of them is deleted. *)
BuyerHasTheBundle ==
  \A o \in Ids : \A c \in orders[o].paidFor : c \in Opened /\ child[c] # "gone"

(* And nothing that it held at no press of theirs. *)
NothingElseOpens == Opened \subseteq UNION {orders[o].shown : o \in WithStatus("paid")}

(* A buyer pays at most once for one listing. *)
PaysOnce == Cardinality({o \in Ids : orders[o].charged}) <= 1

(* The fee and the seller's share are counted from the amount on the order. *)
FeeFromTheAmount == \A o \in WithStatus("paid") : orders[o].share = orders[o].amount

(* The payment page asks for the amount on the order. *)
AskedIsTheAmount ==
  \A t \in Tabs : tab[t].at = "payment page" => orders[tab[t].order].asked = orders[tab[t].order].amount

(* Every paid order is in one payout or waits for one, and a payout holds nothing else. *)
OnePayoutPerOrder ==
  \A o \in Ids :
    /\ orders[o].inPayouts <= 1
    /\ orders[o].inPayouts = 1 => orders[o].status = "paid" /\ orders[o].covered = orders[o].share
=============================================================================
