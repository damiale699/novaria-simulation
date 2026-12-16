# NOVARIA — Città artificiale osservabile

NOVARIA è un esperimento di simulazione sociale agent-based ispirato a una città italiana contemporanea.

## La direzione del progetto
NOVARIA deve essere una città da osservare ed esplorare, non una dashboard di statistiche. La schermata principale sarà una mappa urbana interattiva: quartieri, strade, edifici, cittadini in movimento, attività e luoghi ispezionabili. L'osservatore potrà selezionare una persona, seguirla, consultare la sua giornata, la sua famiglia, il lavoro, le relazioni e la cronologia.

## Stato attuale
La pagina pubblicata è soltanto una demo iniziale con indicatori e profili generati. **Non rappresenta ancora la nuova architettura né una città autonoma realistica.** La riprogettazione è descritta in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Architettura prevista
- Simulation Core agent-based, deterministico e separato dall'interfaccia.
- Mondo spaziale con coordinate, quartieri, rete stradale, edifici e punti di interesse.
- Cittadini persistenti con bisogni, obiettivi, risorse, routine, memoria e relazioni.
- Sistemi distinti per movimento, famiglie, lavoro, mercati, società, istituzioni ed eventi.
- Renderer interattivo mobile-first, con camera touch, zoom, selezione e modalità segui-cittadino.
- Cronologia causale, snapshot e replay.

## Tempo e autonomia
La prima versione gira nel browser mentre la pagina è aperta e salva localmente. Un sito statico GitHub Pages non può continuare a simulare 24/7 quando il browser è chiuso. La persistenza server-side sarà valutata solo in una fase successiva e senza costi non approvati.

## Principi
- Nessuna API o infrastruttura a pagamento senza consenso esplicito.
- Nessun movimento decorativo scollegato dal motore.
- Nessuna economia finta: transazioni e indicatori devono derivare da regole verificabili.
- Seed riproducibile, log eventi e test.
- NOVARIA resta separata da EVOLVE.
