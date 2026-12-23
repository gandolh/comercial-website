# User flows

The four flows Mercatus exists for, in the words on the screen, which are Romanian. They were read from the code at
`d06bb2b` (2026-12-23) and drawn with `/statechart`: TLC walked every order of steps in each. What happens when two of
these steps overlap is in the [verify-orders skill](../.claude/skills/verify-orders/SKILL.md). The parts behind the
screen are in [architecture.md](architecture.md).

A red state is a mistake in Mercatus, and the text under the chart names the task that closes the path to it.

## Sell a file

```mermaid
stateDiagram-v2
  s0: Adaugă anunț: Categorie și Detalii
  s1: Fișiere: Continuă e oprit fără un fișier
  s2: Imagini și Preț
  s3: Verifică și publică
  s4: Ai atins limita de 5 anunțuri pe săptămână.
  s5: Anunțurile mele, Active
  s6: Anunțul e șters
  s7: Anunțurile mele, Expirate
  s8: Anunțurile mele, Inactive
  s9: În Inactive și în Expirate
  s10: Nu am putut actualiza anunțul. Încearcă din nou.
  [*] --> s0
  s0 --> s1: apeși Continuă
  s1 --> s2: încarci fișierul și apeși Continuă
  s2 --> s3: apeși Continuă
  s3 --> s4: apeși Publică anunțul [5 publicate în ultimele 7 zile]
  s3 --> s5: apeși Publică anunțul
  s4 --> s5: apeși din nou, după ce se eliberează un loc
  s5 --> s6: apeși Șterge și confirmi
  s5 --> s7: trec 30 de zile
  s5 --> s8: apeși Pauzează
  s7 --> s5: apeși Reînnoiește (+30 zile)
  s7 --> s6: apeși Șterge și confirmi
  s8 --> s5: apeși Activează
  s8 --> s6: apeși Șterge și confirmi
  s8 --> s9: trec cele 30 de zile
  s9 --> s8: apeși Reînnoiește (+30 zile)
  s9 --> s10: apeși Activează
  s10 --> s8: apeși Reînnoiește (+30 zile)
```

A listing goes on the site only with a file, and stays for 30 days. The limit counts what was published in the last 7
days, drafts not included. A listing that isn't published yet is a draft: it waits in Inactive, and its address opens
the step that is missing.

A paused listing whose 30 days pass is in two tabs at once. It can't be activated, and the message doesn't say why.
Renewing it in Expirate gives it 30 days again and leaves it paused.

Left out: a save that fails ("Nu am putut salva modificările.", the step stays open), the question for a price when
there is none, the edit page and what it does to the files, a bundle, and deleting a paused listing whose 30 days are
over. A listing somebody ordered is only hidden when it is deleted: its buyers see it in the next chart.

Read from `d06bb2b`.

## Buy and download

```mermaid
stateDiagram-v2
  s0: Pagina anunțului: Cumpără pentru 49 RON
  s1: Pagina anunțului: Descarcă asset
  s2: Plată confirmată
  s3: Nu am putut descărca fișierul. Încearcă din nou.
  s4: Eroare la inițierea plății. Încearcă din nou.
  s5: Fișierul e descărcat
  s6: Autentificare
  s7: Plată în așteptare
  s8: Comenzile mele: Plătit
  s9: Comenzile mele: fișierele, sub comandă
  s10: Anunțul nu a fost găsit sau a fost dezactivat.
  [*] --> s0
  [*] --> s1
  s0 --> s6: apeși butonul [neautentificat]
  s0 --> s2: apeși Cumpără
  s0 --> s1: apeși Cumpără [plătit deja în altă filă]
  s0 --> s4: apeși Cumpără [plata nu pornește]
  s0 --> s7: apeși Cumpără [confirmarea nu ajunge]
  s1 --> s6: apeși butonul [neautentificat]
  s1 --> s3: apeși Descarcă [serverul nu răspunde]
  s1 --> s5: apeși Descarcă
  s2 --> s1: apeși Descarcă
  s2 --> s8: apeși Toate comenzile mele
  s3 --> s5: apeși din nou
  s4 --> s2: apeși din nou
  s6 --> s1: te autentifici și deschizi anunțul
  s6 --> s0: te autentifici și deschizi anunțul
  s7 --> s2: reîncarci pagina
  s8 --> s1: apeși Descarcă
  s8 --> s9: vânzătorul șterge anunțul
  s8 --> s10: apeși Descarcă [anunț pauzat sau expirat]
  s9 --> s5: apeși Descarcă
  classDef breaks fill:#ffecee,stroke:#e72e3b,stroke-width:2.5px,color:#cd2834
  class s10 breaks
```

The chart has two starts: a file with a price, and a free one, which has the download button at once and never becomes
an order. A file you bought before shows the download button too, instead of "Cumpără". Paying is simulated: "Cumpără"
leads straight to the page that confirms it, and that page asks the server to mark the order paid. When this request is
lost, the page says "Plată în așteptare", and reloading it asks again.

The red state: the seller paused the listing, or its 30 days passed. The files are still yours and the server still
gives them, but "Descarcă" opens the listing's page, which is closed. The link after paying does the same.
[Task 65](../corpus/briefs/todo/65-a-buyer-reaches-the-files-of-a-paused-listing.md) lists the files under the order
instead, as for a deleted listing.

Left out: the price that changes while you decide (the order takes the price of the moment when you press), a bundle,
"Fișiere actualizate pe …", and what a payment provider that can fail does to an order
([task 90](../corpus/briefs/todo/90-a-failed-checkout-leaves-the-order-waiting.md)).

Read from `d06bb2b`.

## Review a file you bought

```mermaid
stateDiagram-v2
  s0: Recenzii cumpărători, fără formular
  s1: Lasă o recenzie
  s2: Selectează o notă.
  s3: Eroare la trimiterea recenziei. Încearcă din nou.
  s4: Recenzia ta
  s5: Nu am putut șterge recenzia. Încearcă din nou.
  s6: Editează recenzia ta
  [*] --> s0
  s0 --> s1: cumperi fișierul și revii la anunț
  s1 --> s2: apeși Trimite recenzia [fără stele]
  s1 --> s3: apeși Trimite recenzia [serverul nu răspunde]
  s1 --> s4: apeși Trimite recenzia
  s2 --> s1: alegi de la 1 la 5 stele
  s3 --> s4: apeși din nou
  s4 --> s1: apeși Șterge recenzia
  s4 --> s5: apeși Șterge recenzia [serverul nu răspunde]
  s4 --> s6: apeși Editează
  s5 --> s1: apeși din nou
  s6 --> s4: apeși Actualizează recenzia sau Anulează editarea
```

Only somebody with a paid order for the listing gets the form, and never its seller. A free file has no orders, so
nobody reviews it. There is one review a person: sending again changes it. The form is on the listing's page, so a
paused, an expired or a deleted listing can't be reviewed.

Left out: signing in, reviews that don't load ("Nu am putut încărca recenziile.", with a retry), and an update that
fails, which shows the same message as a first review and stays open.

Read from `d06bb2b`.

## Take a payout

```mermaid
stateDiagram-v2
  s0: Câștiguri: 0,00 RON disponibil, Retrage (simulat) e oprit
  s1: Nu am putut încărca câștigurile.
  s2: Câștiguri: 47,77 RON disponibil
  s3: Retragerea nu a reușit. Încearcă din nou.
  s4: Ultima retragere simulată: 47,77 RON
  s5: Câștiguri: 47,77 RON disponibil, dar retras în altă filă
  s6: Retragerea nu a reușit, soldul e deja retras
  [*] --> s0
  s0 --> s1: deschizi panoul [serverul nu răspunde]
  s0 --> s2: cineva cumpără de la tine
  s1 --> s0: apeși Încearcă din nou
  s2 --> s3: apeși Retrage (simulat) [serverul nu răspunde]
  s2 --> s4: apeși Retrage (simulat)
  s2 --> s5: retragi în altă filă
  s3 --> s4: apeși din nou
  s4 --> s2: cineva cumpără de la tine
  s5 --> s6: apeși Retrage (simulat)
  s6 --> s0: reîncarci pagina
```

The section is on the seller's dashboard. A sale of 49 RON leaves 47,77 after the 2.5% fee. "Retrage (simulat)" takes
the whole balance and moves no money. A request that got no answer is sent again with the same id, so the balance goes
out once even when the first one had arrived.

Left out: the list of sales, and the balance the page still shows until the server's new one arrives. "Soldul e deja
retras" is not on the screen: the message is the same as when the server doesn't answer.

Read from `d06bb2b`.
