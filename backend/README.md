# Financial Analysis & Fraud Detection - Backend Service

RESTful API backend and machine learning engine for the Financial Statement Analysis and Corporate Fraud Detection System, built with Python, Flask, SQLAlchemy, and Scikit-Learn.

---

## 1. Features

- **Automated Financial ETL**: Ingests, parses, and validates financial statement Excel files (.xlsx) and CSVs.
- **Financial Ratio Computation**: Calculates 15+ standard financial indicators covering liquidity, solvency, asset turnover, profitability, and DuPont analysis.
- **Machine Learning Fraud Engine**: Pre-trained Random Forest and XGBoost models classify fraud risk probability and flag corporate anomalies.
- **Multi-Schema Database Architecture**: Separated PostgreSQL schemas for security, companies, finance, analytics, ML, and auditing.
- **Stateless JWT & Google OAuth**: Token-based access management with role-based authorization.
- **Automated Database Setup**: On launch, verifies table availability and automatically executes `BaseDatos/schema.sql` if tables are not found.
- **CLI Migration Command**: Standalone initialization script via `python init_db.py`.

---

## 2. Tech Stack

- **Language**: Python 3.9+
- **Framework**: Flask, Flask-SQLAlchemy, Flask-JWT-Extended, Flask-CORS
- **Database**: PostgreSQL 12+ (psycopg2-binary)
- **Data & ML**: pandas, openpyxl, scikit-learn, xgboost, numpy, scipy
- **Deployment**: Gunicorn

---

## 3. Directory Structure

```
backend/
├── app/
│   ├── controllers/       # HTTP request handlers (auth, empresas, finanzas, etc.)
│   ├── models/            # SQLAlchemy database models
│   ├── routes/            # Blueprint endpoint routing definitions
│   ├── utils/             # ETL, ML fraud inference, email, decorators
│   ├── extensions.py      # SQLAlchemy, JWT, Mail extensions
│   └── __init__.py        # Flask application factory
├── ml_models/
│   └── Modelos_Entrenados/ # Pre-trained ML model pickle files (.pkl)
├── config.py              # Environment configuration loader
├── init_db.py             # CLI database migration script
├── requirements.txt       # Python package dependencies
├── run.py                 # Application entry point with auto-migration
└── .env.example
```

---

## 4. Setup and Installation

### Prerequisites
- Python 3.9 or higher
- PostgreSQL 12 or higher

### Installation Steps

1. Create and activate a virtual environment:
   ```bash
   python -m venv venv
   # On Windows:
   venv\Scripts\activate
   # On Linux/macOS:
   source venv/bin/activate
   ```

2. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```

3. Configure environment variables:
   Copy `.env.example` to `.env`:
   ```bash
   cp .env.example .env
   ```
   Edit `.env` with your PostgreSQL database URL and secret keys.

4. Initialize the database:
   Run the CLI initializer (or simply start the server):
   ```bash
   python init_db.py
   ```

5. Start the development server:
   ```bash
   python run.py
   ```
   The backend API will run on `http://localhost:5000`.
