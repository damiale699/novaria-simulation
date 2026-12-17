# Verdello — registro iniziale di realtà commerciali e produttive

Questo documento è una lista di controllo per verificare la copertura della cartografia OSM di NOVARIA. **Non è un censimento completo** e non autorizza a inventare coordinate, edifici o attività.

## Attività individuate da verificare sulla mappa

| Attività | Categoria indicativa | Indirizzo pubblicato |
|---|---|---|
| Carrefour Market | Supermercato | Via Papa Giovanni XXIII, 5 |
| R-Tubi S.p.A. | Produzione / fornitura industriale | Via Roma, 23 |
| Angiolini Srl | Forniture per edilizia | Via Adua, 59 |
| KAN Logistics | Logistica e magazzino | Corso Italia, 12 |
| Logistic Company | Logistica integrata | Corso Italia, 51 |
| Dielle Ceramiche Srl | Showroom ceramiche | Viale Friuli, 9/11/13 |
| Phoenix International S.p.A. | Lavorazioni metalmeccaniche | Viale Lombardia, 18 |
| Tecno Project Industriale | Impianti industriali | Via delle Campagne, 8 |
| Lemie Spa | Produzione accessori moda | Viale dell'Artigianato, 10 |
| Duzioni Mobili S.N.C. | Arredamento | Via Leonardo Da Vinci, 25 |
| Program 97 | Informatica / assistenza | Via Papa Giovanni XXIII, 35 |
| Intesa Sanpaolo | Banca | Via Cavour, 19 |
| Comune di Verdello | Municipio | Via Camillo Benso Conte di Cavour, 23/A |
| Studio Casa Verdello | Agenzia immobiliare | Via Gaetano Donizetti, 9 |
| Tecnocasa Verdello | Agenzia immobiliare | Via Guglielmo Marconi, 12 |
| Centro Commerciale Francesca | Centro commerciale | Viale Piemonte |

## Regole di importazione

1. Un'attività entra nella simulazione solo se è verificata come attività di Verdello e può essere associata a un oggetto geografico affidabile.
2. Preferire l'oggetto OSM con nome, categoria e indirizzo coerenti; usare il suo edificio reale o il punto POI reale.
3. Non collocare un'attività usando il solo indirizzo se la geocodifica non è verificata.
4. Non creare un'azienda fittizia per riempire un capannone senza nome.
5. Le aree industriali devono derivare da poligoni reali `landuse=industrial` e/o da edifici OSM classificati come industriali o magazzini.
6. Se un dato manca da OSM, segnalarlo come lacuna cartografica invece di inventarlo.
7. I dati economici (fatturato, salari, scorte, dipendenti simulati) restano variabili dell'esperimento e non devono essere presentati come dati reali dell'azienda.

## Stato

- Il renderer NOVARIA v9 legge edifici, strade, POI e aree industriali direttamente dai dati OSM.
- I POI con nome vengono mostrati come attività reali mappate; i cittadini possono lavorare e acquistare presso il POI specifico.
- Il dataset OSM viene conservato nella Cache API locale dopo un caricamento riuscito.
- La lista sopra è un controllo di copertura ancora da riconciliare con gli oggetti OSM: non affermare che tutte queste attività siano già presenti sulla mappa.
