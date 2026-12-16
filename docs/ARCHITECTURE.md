# NOVARIA — Architettura della città osservabile

## Decisione fondamentale
NOVARIA non sarà una dashboard che aggiorna indicatori. Sarà una simulazione urbana spaziale e agent-based, osservabile dall'alto: la mappa è la schermata principale e i cittadini sono entità individuali visibili, selezionabili e seguibili.

Gli indicatori restano strumenti secondari. Non sostituiscono mai la città.

## Esperienza dell'osservatore
### Schermata principale: la città viva
- Vista dall'alto/isometrica leggera, progettata prima per iPhone e poi per desktop.
- Quartieri distinti, strade, incroci, piazze, parchi, abitazioni, uffici, negozi, fabbriche, scuole, municipio e servizi.
- Cittadini rappresentati da piccoli personaggi con posizione e destinazione; movimento visibile lungo strade e percorsi pedonali.
- Ciclo giorno/notte, meteo e stagioni che influenzano attività e spostamenti.
- Camera trascinabile, zoom con pinch, selezione con tap e modalità segui cittadino.
- Animazioni sobrie e leggibili: non simulare movimenti che il motore non ha deciso.

### Ispezione individuale
Toccando una persona si apre una scheda con identità, età, occupazione, reddito, patrimonio, nucleo familiare, bisogni, stato corrente, obiettivi, relazioni, cronologia personale, destinazione, motivazione dell'azione corrente e decisioni recenti.
La scheda distingue fatti simulati, motivazioni modellate e testo narrativo generato.

### Ispezione dei luoghi
Toccando un edificio si vedono funzione, gestore, lavoratori, orari, capacità, scorte, attività economica, residenti o visitatori e cronologia.

### Tempo e osservazione
- Pausa, un passo, velocità regolabile e avanzamento fino a una data.
- Il tempo simulato scorre mentre la sessione è aperta; il tempo offline non viene inventato.
- Ogni evento importante compare in una cronologia consultabile e collegata alle persone e ai luoghi coinvolti.
- Possibilità di seguire un individuo, un nucleo familiare, un'impresa o un quartiere.

## Architettura tecnica
### 1. Simulation Core
Motore deterministico con seed esplicito, indipendente da Canvas, DOM e componenti grafici.
- WorldState: data simulata, quartieri, rete stradale, edifici, cittadini, famiglie, imprese, istituzioni e mercati.
- AgentSystem: bisogni, obiettivi, pianificazione, scelta attività, decisioni e memoria episodica.
- MovementSystem: percorsi sulla rete, destinazioni, tempi di viaggio e congestione.
- HouseholdSystem: convivenza, redditi condivisi, spese e cura.
- WorkSystem: turni, presenze, assunzioni, disoccupazione e salari.
- MarketSystem: beni, scorte, prezzi, domanda, offerta e transazioni.
- SocialSystem: incontri, conoscenze, amicizie, legami, conflitti e gruppi.
- CivicSystem: servizi, imposte, bilancio, partiti, opinione pubblica ed elezioni.
- EventSystem: eventi causali e conseguenze.
- Clock: tick a granularità multipla (minuti per mobilità, ore per attività, giorni per bisogni e contabilità, mesi/anni per demografia e politica).
- EventLog: eventi append-only, con timestamp, entità coinvolte e causa.
- Random: generatore pseudo-casuale seeded; nessuna casualità globale incontrollata.

### 2. Presentation Layer
Renderer 2D Canvas, prima scelta per il prototipo mobile, leggero e senza dipendenze esterne, con coordinate mondo separate dai pixel schermo.
- Disegna terreno, isolati, strade, edifici, alberi, persone, overlay e selezioni.
- Interpolazione visiva tra posizioni decise dal motore; la grafica non decide il comportamento.
- Camera con pan/zoom touch, hit-testing e livelli di dettaglio.
- Pannelli HTML accessibili per ispezionare cittadini e luoghi.
- Gli indicatori economici/sociali sono una vista secondaria, non la home.

### 3. Application Layer
Gestisce comandi dell'osservatore, salvataggi, caricamento, replay e sincronizzazione fra motore e renderer.
- Comandi espliciti: pausa, velocità, seleziona, segui, ispeziona, interventi autorizzati.
- Snapshot periodici + log eventi per ripristino e replay.
- Versione dello schema dei salvataggi e migrazioni.
- Separazione tra dati del mondo, stato UI e preferenze dell'osservatore.

### 4. Persistence e backend
Prima fase: salvataggi locali sul dispositivo, esportabili/importabili, nessuna API a pagamento.
Seconda fase, solo se necessaria e approvata: backend gratuito o self-hosted per persistenza continua, accesso da più dispositivi e simulazione server-side.
Un sito statico GitHub Pages non può eseguire una simulazione 24/7 quando il browser è chiuso. La prima versione sarà live durante la sessione aperta; autonomia offline continua richiede un processo server sempre attivo.

## Modello del cittadino
Ogni cittadino è un'entità persistente con ID stabile, caratteristiche demografiche e biografia, bisogni con intensità variabile (fame, energia, sicurezza, socialità, appartenenza, realizzazione), risorse, reddito, patrimonio, debiti e vincoli, preferenze, tratti e obiettivi, famiglia, rete sociale, lavoro, competenze, orari, posizione, destinazione, attività, piano corrente e memoria degli eventi personalmente rilevanti.

Non serve un LLM per ogni decisione. La scelta quotidiana usa utility scoring, regole, vincoli e pianificazione leggera. Un modello linguistico, se introdotto, potrà generare dialoghi o riassunti su richiesta, senza controllare arbitrariamente il motore e senza costi non autorizzati.

## Modello spaziale
La città è costruita come dati, non disegnata soltanto come immagine: coordinate del mondo, quartieri e lotti, rete stradale e percorsi pedonali, edifici con ingressi/capacità/funzioni, punti di interesse e servizi. Ogni posizione visibile corrisponde a una posizione valida nel mondo simulato. Ogni spostamento ha origine, destinazione, percorso, durata e motivo.

## Ciclo di simulazione
1. Il clock avanza.
2. Scadono attività e impegni.
3. Si aggiornano bisogni e vincoli.
4. Gli agenti valutano opzioni e pianificano.
5. Il sistema mobilità calcola i percorsi.
6. Gli agenti si muovono.
7. Si risolvono incontri, lavoro, consumi e transazioni.
8. Si applicano eventi causali.
9. Si registrano eventi e snapshot.
10. Il renderer mostra il nuovo stato senza inventare azioni.

Le attività costose sono distribuite su tick diversi e aggiornate per livello di dettaglio, senza perdere coerenza.

## Scala e prestazioni
- Prototipo: 100 cittadini, una piccola città, un insieme limitato ma completo di luoghi e attività.
- Step successivi: 500, 1.000 e poi 5.000 cittadini, solo dopo profiling e test.
- LOD: simulazione dettagliata per persone vicine/seguite; simulazione aggregata ma causalmente coerente per agenti lontani.
- Target iniziale: interazione fluida su iPhone; ridurre dettagli grafici prima di falsificare la simulazione.

## Principi di integrità
- Seed e replay riproducibili.
- Ogni evento importante ha una causa rintracciabile.
- Nessun cittadino si teletrasporta per comodità grafica.
- Nessuna transazione avviene senza contropartita contabile.
- Nessun indicatore viene aggiornato separatamente dai fatti che lo producono.
- Il sindaco non controlla il voto e non modifica retroattivamente le preferenze.
- Le semplificazioni sono dichiarate e i modelli sono sottoposti a test.
- NOVARIA resta separata da EVOLVE.
- Nessun servizio a pagamento viene attivato senza consenso esplicito.

## Piano di implementazione
### Fase A — Città visibile
Sostituire la dashboard come schermata iniziale con una mappa interattiva reale, quartieri, strade, edifici e cittadini mobili. Implementare camera touch, selezione, schede di cittadini/edifici, orologio e pausa.

### Fase B — Vita individuale
Bisogni, routine, casa-lavoro, percorsi, destinazioni, attività e cronologia individuale. Seguire un cittadino per un'intera giornata.

### Fase C — Famiglie e luoghi economici
Nuclei familiari, imprese, turni, salari, acquisti e scorte. Le azioni visibili devono corrispondere a transazioni e regole.

### Fase D — Società emergente
Relazioni, gruppi, opinione pubblica, servizi, bilancio, partiti, elezioni e crisi.

### Fase E — Persistenza continua
Valutare un processo server-side solo dopo aver dimostrato il valore del modello locale e ottenuto consenso esplicito sui costi/hosting.
