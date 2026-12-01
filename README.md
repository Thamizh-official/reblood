# ReBlood — Smart Blood & Organ Emergency Finder

![Node.js](https://img.shields.io/badge/Backend-Express%204.21-10b981?style=flat-square)
![Map](https://img.shields.io/badge/Geo-Haversine%20%2B%20Leaflet-ef4444?style=flat-square)
![Port](https://img.shields.io/badge/Default%20Port-5050-slate?style=flat-square)

**ReBlood** is a full-stack emergency blood donor dispatch and organ allocation coordination platform. It pairs a Node.js/Express geo-matching backend (`server.js`, `src/`) with a Leaflet map and Tailwind-styled emergency dashboard (`public/`).

---

## Core Modules & Capabilities

### 1. Blood Donor Geo-Matching (`src/matchingEngine.js`)
- **Haversine Geodesic Distance**: Computes exact great-circle distance (km) and estimated urban drive time between hospital and donor coordinates.
- **Medical Eligibility & 90-Day Cooldown**: Enforces active status, age (`18–65`), weight (`>= 50 kg`), and mandatory 90-day gap since `lastDonationDate`.
- **ABO/Rh Compatibility Matrix**: Maps recipient blood types (`A+` through `O-`) to valid donor groups, with exact-match prioritization over universal substitutes.
- **Multi-Factor Ranking**: Scores eligible donors within a `25 km` radius (expanded by `1.5x` to `37.5 km` for `CRITICAL` SOS alerts) by proximity, response reliability, and exact blood group match.

### 2. Organ Compatibility & Allocation (`src/organCompatibilityEngine.js`)
- **ABO Cross-Matching & HLA Typing**: Evaluates 6-antigen mismatches across `HLA-A`, `HLA-B`, and `HLA-DR` loci.
- **Cold Ischemia Time (CIT) Limits**: Enforces maximum organ preservation windows (`HEART: 4h`, `LUNG: 6h`, `LIVER: 12h`, `PANCREAS: 12h`, `KIDNEY: 24h`).
- **Composite Allocation Scoring**: Weights clinical urgency (`45%`), HLA match (`35%`), and transport proximity (`20%`), alongside MELD/KDPI waitlist sorting (`/api/organ/match`).

### 3. Emergency Dispatch & Live Dashboard (`public/`)
- **Emergency SOS & Live Map**: Broadcasts blood SOS requests, plots hospitals/donors on an interactive Leaflet map, and tracks donor `ACCEPT` / `DECLINE` responses (`BROADCASTING` → `PARTIALLY_ACCEPTED` → `FULFILLED`).
- **SMS Dispatch Gateway (`src/smsNotificationGateway.js`)**: Formats urgent SOS messages with acceptance deep-links and maintains a dispatch audit log.
- **Blood Banks & Stock View**: Displays hospital and regional blood bank inventory metrics.

---

## Project Structure

```text
reblood/
├── server.js                         # Express API server, static serving & auto-port fallback (5050+)
├── package.json                      # Dependencies (express, cors) & start script
├── test_suite.js                     # Verification tests for Haversine, ABO rules & HLA matching
├── src/
│   ├── dataStore.js                  # In-memory hospitals, blood banks, donors, organ waitlist & SOS state
│   ├── matchingEngine.js             # Haversine distance, eligibility checks & blood donor ranking
│   ├── organCompatibilityEngine.js   # HLA mismatch, CIT preservation bounds & organ scoring
│   └── smsNotificationGateway.js     # Emergency SMS batch formatter & delivery telemetry
├── public/
│   ├── index.html                    # 4-tab UI (Emergency SOS Map, Donor Simulator, Organ Registry, Blood Banks)
│   ├── app.js                        # Frontend API integration & Leaflet map markers
│   └── style.css                     # Custom map & dashboard styles
├── launch.bat                        # Windows launcher (uses bundled node.exe or system Node)
├── run.bat                           # Wrapper calling launch.bat
└── RUN_ON_ANY_PC.bat                 # Portable Windows launcher
```

---

## REST API Reference

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/hospitals` | List registered hospitals with coordinates |
| `GET` | `/api/blood-banks` | List blood banks and unit stock by blood group |
| `GET` | `/api/donors` | Filter donors (`?bloodGroup=&status=active`) with live eligibility status |
| `POST` | `/api/donors/:id/toggle-status` | Toggle donor active/offline availability |
| `POST` | `/api/emergency/blood` | Trigger SOS broadcast and return ranked matching donors |
| `GET` | `/api/emergency/active` | Retrieve active SOS emergencies |
| `POST` | `/api/emergency/respond` | Record donor `ACCEPT` or `DECLINE` response |
| `GET` | `/api/organ/waitlist` | Fetch organ recipient waitlist |
| `POST` | `/api/organ/match` | Match donor organ & blood group against waitlist sorted by MELD/KDPI |
| `GET` | `/api/stats` | Aggregated donor, reserve unit, emergency, and organ pledge counts |

---

## Environment Variables

| Variable | Default | Behavior |
| :--- | :--- | :--- |
| `PORT` | `5050` | Starting HTTP port; automatically increments (`5051`, `5052`, ...) if `EADDRINUSE` occurs |

---

## Setup & Execution

### Windows (Portable or System Node.js)

```bat
launch.bat
```

### Standard Node.js Setup

```bash
npm install
npm start
# or
node server.js
```

The server automatically opens **`http://localhost:5050`** in your browser.

### Verification Script

```bash
node test_suite.js
```
