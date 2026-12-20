# SAFE//SIGNAL
### AI-Powered Road Risk Intelligence & Safety Intervention Platform

![Python](https://img.shields.io/badge/Python-3.15-blue)
![JavaScript](https://img.shields.io/badge/JavaScript-Vanilla-yellow)
![HTML5](https://img.shields.io/badge/HTML5-Frontend-orange)
![CSS3](https://img.shields.io/badge/CSS3-Styling-blue)
![SQLite](https://img.shields.io/badge/Database-SQLite-lightgrey)
![Status](https://img.shields.io/badge/Project-Hackathon%20Prototype-green)

**SAFE//SIGNAL** is a road safety intelligence platform designed to identify potentially dangerous road segments, prioritize safety interventions, and help authorities monitor road-risk conditions through a centralized dashboard.

It focuses on the hackathon theme:

**Safer Speeds on Rural Roads and Highways**

The platform analyses road-related parameters, calculates risk scores, classifies roads according to their risk levels, and provides recommendations to support proactive road safety decisions.

---

## 1. Problem Statement

Road safety remains a major challenge, particularly on rural roads and highways where speeding, poor visibility, road conditions, traffic density, and accident history can contribute to dangerous situations.

Traditional road safety monitoring can be fragmented, making it difficult to:

- Identify high-risk road segments.
- Prioritize roads requiring immediate attention.
- Understand the factors contributing to road risk.
- Monitor speed-limit compliance.
- Coordinate and track safety interventions.
- Maintain historical records of road assessments.

There is a need for a centralized intelligence system that can transform road-related information into actionable safety insights.

## 2. Proposed Solution

SAFE//SIGNAL provides a centralized road-risk intelligence and intervention management platform.

The system accepts road-related information and evaluates each road using a rule-based risk-scoring engine.

Based on the calculated score, roads are classified into four risk categories:

- LOW
- MODERATE
- HIGH
- CRITICAL

The platform then presents prioritized road assessments, recommended safety actions, speed-compliance information, intervention tracking, alerts, analytics, and historical records.

Its objective is to support proactive road safety planning rather than relying only on reactive responses after accidents occur.

## 3. Key Features

### 3.1 Spatial Intelligence Dashboard

- Centralized road-risk monitoring.
- Road network schematic with road markers.
- Visual representation of road-risk information.
- Individual road profiles and assessment details.

### 3.2 Priority Queue

- Ranks roads according to calculated risk scores.
- Highlights high-priority and critical road segments.
- Helps identify roads that require attention first.

### 3.3 Road Risk Intelligence

- Displays individual road assessments.
- Shows risk scores and classifications.
- Identifies contributing risk factors.
- Provides recommended safety interventions.

### 3.4 Field Data Entry

Allows users to register new roads with the following information:

- Road ID
- Location
- Speed limit
- Average speed
- Traffic density
- Visibility
- Road condition
- Accident history

Newly registered road information can be incorporated into the intelligence network.

### 3.5 Intervention Operations

- Register safety interventions.
- Associate interventions with road segments.
- Specify recommended actions and priorities.
- Add operational notes.
- Track intervention progress.

Intervention statuses:

- PENDING
- IN_PROGRESS
- COMPLETED

### 3.6 Safety Impact & Performance Analytics

Provides an overview of intervention operations, including:

- Total registered directives.
- Intervention completion percentage.
- Critical-priority interventions.
- Active work.
- Status distribution.
- Road-wise intervention information.

These are operational tracking metrics, not measured reductions in accidents.

### 3.7 Speed Compliance Monitoring

- Compares average road speed against the speed limit.
- Identifies roads exceeding their speed limits.
- Calculates speed differences.
- Displays the overall compliance percentage.

### 3.8 Priority Alert Centre

- Generates risk-related alerts.
- Highlights critical road conditions.
- Identifies speeding and visibility concerns.
- Helps users identify roads requiring attention.

### 3.9 Session Intelligence

- Stores and analyses previous assessment sessions.
- Displays total analysis sessions.
- Tracks road assessments.
- Calculates average risk scores.
- Identifies the highest-risk road.
- Provides historical risk trends.

### 3.10 Record Archive

- Maintains historical road assessments.
- Stores analysis results in SQLite.
- Allows previous assessment records to be reviewed.

---

## 4. Screenshots

The following screenshots are captured from the actual SAFE//SIGNAL application demonstration.

### 4.1 Dashboard Overview

![Dashboard Overview](screenshots/01-dashboard-overview.png)

### 4.2 Risk Terrain and Priority Queue

![Risk Terrain and Priority Queue](screenshots/02-risk-terrain-and-priority-queue.png)

### 4.3 Road Risk Intelligence

![Road Risk Intelligence](screenshots/03-road-risk-intelligence.png)

### 4.4 Road Registration

![Road Registration](screenshots/04-road-registration.png)

### 4.5 Intervention Operations

![Intervention Operations](screenshots/05-intervention-operations.png)

### 4.6 Intervention Status Summary

![Intervention Status Summary](screenshots/06-intervention-status-summary.png)

### 4.7 Speed Compliance

![Speed Compliance](screenshots/06-speed-compliance.png)

### 4.8 Priority Alert Centre

![Priority Alert Centre](screenshots/07-priority-alert-centre.png)

### 4.9 Session Intelligence

![Session Intelligence](screenshots/08-session-intelligence.png)

### 4.10 Record Archive

![Record Archive](screenshots/09-record-archive.png)

---

## 5. Technology Stack

| Component | Technology |
|---|---|
| Frontend | HTML5 |
| Styling | CSS3 |
| Frontend Logic | JavaScript |
| Backend | Python |
| HTTP Server | Python Standard Library |
| Database | SQLite |
| Data Processing | Python |
| Version Control | Git |
| Repository Hosting | GitHub |

The application uses a lightweight Python backend and a native HTML, CSS, and JavaScript frontend without requiring an external web framework.

---

## 6. System Architecture

The application follows a simple frontend-backend-database architecture.

```text
                 USER
                   |
                   v
        SAFE//SIGNAL DASHBOARD
             HTML / CSS / JS
                   |
                   v
             PYTHON BACKEND
                app/web.py
                   |
          +--------+--------+
          |                 |
          v                 v
     RISK ENGINE       DATABASE LAYER
   app/risk_engine.py  app/database.py
          |                 |
          v                 v
   Risk Assessment      SQLite Database
   and Classification   data/saferoad.db
          |
          v
   Recommendations
   and Risk Insights
          |
          v
     Dashboard Updates
```

### Main Components

**Frontend**

Responsible for displaying road assessments, dashboards, analytics, forms, intervention records, and user interactions.

**Backend**

Handles HTTP requests, road registration, risk analysis, intervention operations, and data retrieval.

**Risk Engine**

Calculates road-risk scores and assigns risk classifications based on the available road parameters.

**Database Layer**

Stores road analysis sessions, historical assessment results, and intervention records using SQLite.

---

## 7. Risk Assessment Methodology

SAFE//SIGNAL uses a weighted, rule-based risk-scoring model.

The risk score is calculated using five primary factors:

1. Speed violation.
2. Traffic density.
3. Visibility.
4. Road condition.
5. Accident history.

### 7.1 Speed Violation

If the average speed exceeds the speed limit:

`Speed Risk = min(40, (Average Speed - Speed Limit) × 1.5)`

Otherwise, the speed risk contribution is zero.

### 7.2 Traffic Density

| Traffic Density | Risk Points |
|---|---:|
| High | 20 |
| Medium | 10 |
| Low | 0 |

### 7.3 Visibility

| Visibility | Risk Points |
|---|---:|
| Low | 20 |
| Medium | 10 |
| High | 0 |

### 7.4 Road Condition

| Road Condition | Risk Points |
|---|---:|
| Poor | 15 |
| Fair | 8 |
| Good | 0 |

### 7.5 Accident History

| Accident History | Risk Points |
|---|---:|
| High | 15 |
| Medium | 8 |
| Low | 0 |

### 7.6 Final Risk Score

The final score is calculated as:

`Risk Score = Speed Risk + Traffic Risk + Visibility Risk + Road Condition Risk + Accident History Risk`

The score is capped at 100.

### 7.7 Risk Classification

| Risk Score | Classification |
|---|---|
| 0–24 | LOW |
| 25–44 | MODERATE |
| 45–69 | HIGH |
| 70–100 | CRITICAL |

The resulting score is used to prioritize road segments and generate safety recommendations.

**Note:** This is a heuristic demonstration model, not a validated predictive accident model.

---

## 8. Project Structure

```text
SAFE-SIGNAL/
│
├── app/
│   ├── __init__.py
│   ├── main.py
│   ├── risk_engine.py
│   ├── database.py
│   └── web.py
│
├── data/
│   ├── roads.csv
│   ├── saferoad.db
│   └── saferoad_backup.db
│
├── static/
│   ├── assets/
│   ├── index.html
│   ├── style.css
│   └── app.js
│
├── screenshots/
│   ├── 01-dashboard-overview.png
│   ├── 02-risk-terrain-and-priority-queue.png
│   ├── 03-road-risk-intelligence.png
│   ├── 04-road-registration.png
│   ├── 05-intervention-operations.png
│   ├── 06-intervention-status-summary.png
│   ├── 06-speed-compliance.png
│   ├── 07-priority-alert-centre.png
│   ├── 08-session-intelligence.png
│   └── 09-record-archive.png
│
├── reports/
├── tests/
├── requirements.txt
├── README.md
└── .gitignore
```

---

## 9. Installation and Setup

### Prerequisites

- Python 3.x
- Git
- Windows, Linux, or macOS
- A modern web browser

### Step 1: Clone the Repository

```bash
git clone https://github.com/Anirudh-180707/SAFE-SIGNAL.git
cd SAFE-SIGNAL
```

### Step 2: Create a Virtual Environment

Windows PowerShell:

```powershell
python -m venv .venv
```

### Step 3: Activate the Virtual Environment

```powershell
.\.venv\Scripts\Activate.ps1
```

### Step 4: Install Dependencies

```powershell
pip install -r requirements.txt
```

### Step 5: Start the Application

From the project root:

```powershell
python -m app.web
```

### Step 6: Open the Dashboard

Visit:

```text
http://127.0.0.1:8000/
```

The SAFE//SIGNAL dashboard should now be accessible in your browser.

---

## 10. API Endpoints

The backend exposes the following HTTP endpoints.

| Method | Endpoint | Description |
|---|---|---|
| GET | `/` | Serves the dashboard |
| GET | `/api/roads` | Retrieves road information and risk recommendations |
| GET | `/api/history` | Retrieves historical analysis records |
| GET | `/api/sessions` | Retrieves analysis sessions |
| GET | `/api/interventions` | Retrieves registered interventions |
| GET | `/api/intelligence` | Retrieves session intelligence and analytics |
| POST | `/api/analyse` | Runs road risk analysis |
| POST | `/api/interventions` | Registers a new intervention |
| POST | `/api/roads` | Registers a new road |
| PUT | `/api/interventions/{id}` | Updates an intervention |

---

## 11. Database

SAFE//SIGNAL uses SQLite for persistent storage.

Database location:

```text
data/saferoad.db
```

The database contains the following tables:

- `interventions`
- `road_analysis`
- `sqlite_sequence`

The database supports:

- Saving road analysis results.
- Retrieving previous analysis sessions.
- Maintaining intervention records.
- Updating intervention statuses.
- Viewing historical assessments.

---

## 12. Sample Dataset

The project includes a demonstration dataset:

```text
data/roads.csv
```

It contains road records with parameters such as:

- Road ID
- Location
- Speed limit
- Average speed
- Traffic density
- Visibility
- Road condition
- Accident history

Example road entries include:

- Coimbatore Rural
- Pollachi Highway
- Avinashi Road
- Mettupalayam Road
- Tiruppur Highway
- Palakkad Road
- Sathyamangalam Road
- Udumalpet Road
- Chennai Highway
- Test Highway

**Important:** The included road records and values are synthetic demonstration data. They are not official road measurements, live sensor readings, or verified accident statistics.

---

## 13. Testing and Verification

The project was checked through the following verification activities:

- Python application compilation check.
- JavaScript syntax validation.
- Backend HTTP response checks.
- Road API response validation.
- Risk score and classification validation.
- Recommendation availability checks.
- Intervention status validation.
- SQLite database integrity check.
- Frontend asset availability checks.
- HTML element and JavaScript reference checks.

The application successfully returned road assessment data and intervention information during local verification.

---

## 14. Limitations

The current implementation is a hackathon prototype.

- Road information is based on synthetic demonstration data.
- Average speeds are not collected from live traffic sensors.
- The risk engine uses a heuristic weighted scoring method.
- Risk scores are not validated accident probabilities.
- The road network schematic is illustrative and does not represent verified GPS coordinates.
- Priority alerts are generated from sample road data and are not live emergency notifications.
- Safety performance analytics track intervention operations and do not establish actual accident reduction.

These limitations should be considered before using the platform for real-world road safety decisions.

---

## 15. Future Enhancements

Potential future improvements include:

- Integration with live traffic and speed-monitoring systems.
- GPS-based road mapping.
- Real-time road-condition monitoring.
- Machine learning-based road-risk prediction.
- Integration with weather and visibility data.
- Automated notifications for critical road conditions.
- Role-based access for authorities and field personnel.
- Mobile application for field reporting.
- Integration with official road and accident datasets.
- Evaluation of interventions using verified safety-outcome data.

---

## 16. Hackathon Project

**Project:** SAFE//SIGNAL

**Theme:** Safer Speeds on Rural Roads and Highways

**Category:** Road Safety / AI-Assisted Decision Support

**Development:** Solo Hackathon Project

**Purpose:** To support proactive road safety planning through road-risk assessment, prioritization, and intervention tracking.

---

## 17. Author

**Anirudh L**

GitHub: [Anirudh-180707](https://github.com/Anirudh-180707)

Project Repository: [SAFE-SIGNAL](https://github.com/Anirudh-180707/SAFE-SIGNAL)

---

## 18. Conclusion

SAFE//SIGNAL demonstrates how road-related information can be transformed into structured risk assessments and actionable safety insights.

By combining road-risk scoring, priority ranking, speed-compliance monitoring, intervention management, and historical analytics, the platform provides a unified approach to identifying and prioritizing potentially dangerous road segments.

**SAFE//SIGNAL — Detect Risk. Prioritize Action. Make Roads Safer.**
