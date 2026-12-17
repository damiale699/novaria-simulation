# NOVARIA — Business Simulation Model

## Purpose
Every verified OpenStreetMap business point is represented by a separate simulated enterprise. Geographic identity and public OSM tags are real-world map data; all internal company figures are synthetic model state and must never be presented as the real company's accounts, employees, turnover, solvency, or operational status.

## Real-world fields
When present in OSM, NOVARIA reads the POI name, category, brand, operator, address, opening_hours, website, phone, and email. Missing information remains missing. A building footprint alone does not create a named company. Several POIs may share one building and are kept as separate business entities.

## Simulated enterprise state
Each company maintains:
- employees and attendance at the workplace;
- opening state (using a basic parser for common OSM day/time ranges, otherwise a sector default);
- cash, debt, credit limit, net worth and financial distress;
- revenue, operating costs, daily and monthly performance, margin and tax accrual;
- stock, inventory value, raw materials, finished goods and supplier orders;
- customer visits and transaction journal;
- productivity, utilization, quality and reputation;
- daily and monthly history.

## Economic flows
- Resident purchases are recorded only when the resident reaches the mapped business and the business is open.
- Service visits are scheduled for residents and recorded at the actual mapped service/office point.
- Wages are paid to simulated employees and charged to the employer.
- Rent, utilities and other overhead accrue over simulated time.
- Retail stock is replenished through generic simulated supplier orders with lead time.
- Factories transform raw materials into finished goods and may receive B2B orders from an explicitly simulated external market.
- Public facilities (schools, municipal and emergency services) receive a simulated public budget rather than being treated as ordinary private firms.
- Private firms can use a credit facility and may enter financial distress; this does not change the real-world status of the mapped premises.

## Calibration and limits
Sector costs, prices, margins, credit, supplier lead times, and staffing capacities are initial simulation parameters, not researched company financial statements. They require calibration against published Italian sector statistics or user-provided aggregate assumptions before being interpreted quantitatively. OSM opening-hours parsing supports common weekly day/time ranges only; complex conditional rules and public holidays are not yet fully interpreted.

## Transparency rules
The UI labels all economic and staffing values as simulated. OSM tags are shown separately. A mapped real business is not claimed to be currently open, financially healthy, or employing the simulated citizens.
