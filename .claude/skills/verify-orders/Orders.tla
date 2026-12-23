------------------------------- MODULE Orders -------------------------------
(***************************************************************************)
(* One listing, one buyer with up to three tabs, and the listing's seller. *)
(* The buyer presses Buy, the server keeps an order and sends them to a    *)
(* payment page, and the paid order is their right to the files. The       *)
(* seller's share is counted on the same row.                              *)
(*                                                                         *)
(* One action is what the server does until it waits for something outside *)
(* the process: the payment provider, the disk, the next request. SQL is   *)
(* no such wait. better-sqlite3 answers at once and Kysely's promises      *)
(* resolve in the same turn of the event loop, so the statements of a      *)
(* handler run together, and no request on another connection gets in.     *)
(***************************************************************************)
EXTENDS Naturals, Sequences, FiniteSets

CONSTANTS
  Tabs,       \* the buyer's tabs
  Presses,    \* how often Buy is pressed, in all tabs together
  Prices,     \* the listing costs 1 at first, and the seller raises it by 1 up to this
  Requests,   \* the seller's payout requests, each with an id of its own
  Files,      \* how many files the listing has at the start
  Seller,     \* what the seller and the clock may do: "pause", "expire", "delete", "drop a file"
  CheckoutsFail, \* TRUE: createCheckout can fail
  (* What the code does. The value of today is marked. *)
  PostOrders, \* "one turn": POST /orders reads the listing, finds the order and writes it in one go (the code
              \* today). "steps": something waits between the three
  MarkPaid,   \* "one turn": mark-paid reads the order and writes it in one go (the code today). "steps"
  Payout,     \* "one turn": the balance and the payout, one transaction (the code today). "steps"
  OnFailure,  \* "any fails": a failed checkout sets the order to failed, by its id alone
              \* "waiting fails": only an order that still waits. "stays": the order goes on waiting (the code today)
  FailedCanBePaid, \* TRUE: mark-paid takes a failed order too (the code today)
  Reprices,   \* TRUE: a waiting order takes the listing's price (the code today, brief 68)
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
  orders,   \* the rows in orders, oldest first
  tab,      \* [Tabs -> where the tab's request or page is, and what it has read]
  pressed,  \* how often Buy was pressed
  request   \* [Requests -> where the payout request is, and the balance it has read]

vars == <<price, listing, files, dropping, orders, tab, pressed, request>>
shop == <<price, listing, files, dropping>>

(* An order as POST /orders inserts it. asked, charged, everPaid, inPayouts and covered are not columns:
   what the payment page asks, whether the buyer paid there, whether the row was ever paid, how many
   payouts held it, and the share they paid. *)
NewOrder(amount) ==
  [status |-> "pending", amount |-> amount, share |-> 0,
   asked |-> 0, charged |-> FALSE, everPaid |-> FALSE, inPayouts |-> 0, covered |-> 0]

OnListingPage == [at |-> "listing page", price |-> 0, order |-> 0, amount |-> 0]

Init ==
  /\ price = 1
  /\ listing = "on"
  /\ files = Files
  /\ dropping = 0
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

InsertOrder(t, amount) ==
  /\ orders' = Append(orders, NewOrder(amount))
  /\ tab' = [tab EXCEPT ![t] = [at |-> "asking", price |-> amount, order |-> Len(orders) + 1, amount |-> 0]]

(* A waiting order takes the listing's price, by its id alone. *)
RepriceOrder(t, o, amount) ==
  /\ orders' = IF Reprices THEN [orders EXCEPT ![o].amount = amount] ELSE orders
  /\ tab' = [tab EXCEPT ![t] = [at |-> "asking", price |-> amount, order |-> o, amount |-> 0]]

(* The newest waiting or paid order is taken. created_at has whole seconds, so any of them can be the newest.
   A paid one ends the request: "already paid". *)
Live == WithStatus("pending") \cup WithStatus("paid")

PressBuy(t) ==
  /\ PostOrders = "one turn"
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

(* The buyer has paid. The row says so, with the fee and the seller's share of the amount that was read, unless
   mark-paid refuses a failed order. *)
WriteIfTaken(o, amount) ==
  orders' = IF orders[o].status = "failed" /\ ~FailedCanBePaid
            THEN [orders EXCEPT ![o].charged = TRUE]
            ELSE [orders EXCEPT ![o].charged = TRUE, ![o].status = "paid", ![o].share = amount, ![o].everPaid = TRUE]

WritePaid(t) ==
  LET o == tab[t].order
  IN /\ tab[t].at = "paying"
     /\ WriteIfTaken(o, tab[t].amount)
     /\ tab' = [tab EXCEPT ![t] = OnListingPage]
     /\ UNCHANGED <<shop, pressed, request>>

Pay(t) ==
  LET o == tab[t].order
  IN /\ MarkPaid = "one turn"
     /\ tab[t].at = "payment page"
     /\ RowExists
     /\ IF orders[o].status = "paid" THEN UNCHANGED orders ELSE WriteIfTaken(o, orders[o].amount)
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
  /\ UNCHANGED <<listing, files, dropping, orders, tab, pressed, request>>

(* POST /listings/:id/deactivate and /activate, which asks a published listing for its date and a file *)
Pause ==
  /\ "pause" \in Seller
  /\ listing = "on"
  /\ listing' = "paused"
  /\ UNCHANGED <<price, files, dropping, orders, tab, pressed, request>>

Activate ==
  /\ listing = "paused"
  /\ LastFile = "ordered" => files > 0
  /\ listing' = "on"
  /\ UNCHANGED <<price, files, dropping, orders, tab, pressed, request>>

(* expires_at passes. The listing stays active. *)
Expire ==
  /\ "expire" \in Seller
  /\ listing = "on"
  /\ listing' = "expired"
  /\ UNCHANGED <<price, files, dropping, orders, tab, pressed, request>>

(* DELETE /listings/:id, deleteOrHide(): one transaction. *)
DeleteOrHide ==
  /\ "delete" \in Seller
  /\ listing \in {"on", "paused", "expired"}
  /\ listing' = IF DeleteHides /\ orders # <<>> THEN "hidden" ELSE "gone"
  /\ UNCHANGED <<price, files, dropping, orders, tab, pressed, request>>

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
  /\ UNCHANGED <<price, listing, files, orders, tab, pressed, request>>

DeleteAsset ==
  /\ dropping > 0
  /\ files' = files - 1
  /\ dropping' = dropping - 1
  /\ UNCHANGED <<price, listing, orders, tab, pressed, request>>

(* The code today: the row goes in the turn of the check, in one statement. The file leaves the disk after it. *)
CheckAndDeleteAsset ==
  /\ "drop a file" \in Seller
  /\ LastFile = "ordered"
  /\ listing \in {"on", "paused", "expired"}
  /\ files > 0
  /\ files = 1 => LastFileMayGo
  /\ files' = files - 1
  /\ UNCHANGED <<price, listing, dropping, orders, tab, pressed, request>>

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
