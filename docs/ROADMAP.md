# Roadmap NOVARIA

## Nuova direzione: simulazione urbana osservabile
La priorità non è aggiungere grafici o indicatori. La priorità è rendere la città stessa visibile, esplorabile e comprensibile: persone che si muovono, luoghi con funzioni, attività che accadono e schede individuali consultabili.

La specifica vincolante è [ARCHITECTURE.md](ARCHITECTURE.md).

## Fase A — Città visibile (priorità assoluta)
- Mappa urbana interattiva come schermata iniziale, mobile-first.
- Quartieri, strade, edifici e luoghi con coordinate nel mondo simulato.
- Cittadini visibili e selezionabili, con camera trascinabile e zoom touch.
- Schede per persone ed edifici.
- Orologio simulato, pausa, passo singolo e velocità.
- Nessun movimento puramente decorativo: la grafica riflette lo stato del motore.

## Fase B — Vita individuale
- Motore separato dalla UI, seed riproducibile e log eventi.
- Bisogni, routine, obiettivi e pianificazione individuale.
- Casa, lavoro, negozi, servizi e percorsi reali sulla rete stradale.
- Modalità segui-cittadino e cronologia personale.
- Cicli a granularità multipla e test delle invarianti.

## Fase C — Economia concreta
- Famiglie, redditi condivisi, spese e risparmi.
- Imprese con costi, ricavi, scorte, turni, salari e fallimenti.
- Beni, prezzi, domanda, offerta e transazioni verificabili.
- Bilancio comunale, tassazione e servizi.

## Fase D — Società e politica
- Relazioni, incontri, amicizie, conflitti e gruppi.
- Nascite, mortalità, invecchiamento e migrazioni.
- Partiti, movimenti, campagne e programmi.
- Voto individuale verificabile, proteste, scioperi e crisi di governo.

## Fase E — Persistenza e scala
- Snapshot, replay, esportazione/importazione e recupero.
- Profiling su iPhone e crescita progressiva da 100 a 500, 1.000 e oltre.
- Simulazione server-side 24/7 solo se necessaria e con costi/hosting approvati.

## Principi
- Il motore è indipendente dalla grafica.
- Seed e replay riproducibili.
- Ogni evento importante deve avere una causa rintracciabile.
- Gli indicatori sono secondari e derivano dai fatti simulati.
- Nessun servizio a pagamento senza consenso esplicito.
- NOVARIA è indipendente da EVOLVE.
