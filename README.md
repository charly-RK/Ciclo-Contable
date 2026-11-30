# Financial Statement Analysis & Corporate Fraud Detection System

An enterprise full-stack platform designed for corporate financial statement analysis, ratio computation, and machine learning-powered corporate fraud detection.

---

## 1. Overview

The system automates the ingestion and audit of financial statements (Balance Sheet and Income Statement) from Excel and CSV files. It calculates liquidity, solvency, management, and profitability indicators, while applying pre-trained Machine Learning models (Random Forest and XGBoost) to detect anomalies and flag potential fraudulent transactions.

For in-depth technical specifications and architecture diagrams, refer to [Architecture Documentation](docs/architecture.md).

---

## 2. Technology Stack

### Frontend Client
- **Framework**: React 18 + TypeScript
- **Bundler**: Vite 5
- **UI Components**: Shadcn UI + Radix UI primitives
- **Styling**: Tailwind CSS
- **Data Visualization**: Recharts
- **State Management**: TanStack React Query 5
- **Icons**: Lucide React

### Backend API
- **Language**: Python 3.9+
- **Framework**: Flask
- **ORM**: Flask-SQLAlchemy (PostgreSQL dialect)
- **Authentication**: Flask-JWT-Extended, Flask-Dance (Google OAuth 2.0)
- **Machine Learning**: Scikit-Learn, XGBoost, pandas, numpy, openpyxl
- **Automation**: Automatic startup migration engine and standalone CLI script

### Database Engine
- **RDBMS**: PostgreSQL 12+
- **Schemas**: 6 logical domains (`seguridad`, `empresas`, `financiero`, `analisis`, `machine_learning`, `auditoria`)
- **Scripts**: Standalone database creation and complete schema DDL located in `BaseDatos/`

---

## 3. Repository Structure

```
Ciclo-Contable/
├── BaseDatos/
│   ├── init_database.sql       # Standalone PostgreSQL database creation script
│   └── schema.sql              # Complete multi-schema DDL and initial seeds
├── backend/
│   ├── app/                    # Controllers, models, routes, and utilities
│   ├── ml_models/              # Trained machine learning model artifacts (.pkl)
│   ├── config.py               # Application configuration
│   ├── init_db.py              # CLI database migration script
│   ├── requirements.txt        # Python dependency manifest
│   ├── run.py                  # Backend server entry point
│   └── .env.example
├── frontend/
│   ├── public/                 # Static assets and icons
│   ├── src/                    # React components, pages, hooks, services
│   ├── package.json
│   ├── tailwind.config.ts
│   ├── vite.config.ts
│   └── .env.example
├── docs/
│   └── architecture.md         # Technical architecture and Mermaid diagrams
├── .env.example                # Root environment configuration template
├── .gitignore
└── README.md
```

---

## 4. Quick Start Guide

### Prerequisites
- Python 3.9 or higher
- Node.js 18 or higher
- PostgreSQL 12 or higher

---

### Step 1: Database Setup

You have two options to initialize the PostgreSQL database:

#### Option A: Automated Startup (Recommended)
1. Ensure your local PostgreSQL service is running.
2. Configure `.env` in `backend/` with your connection string:
   ```env
   DATABASE_URL=postgresql://postgres:postgres@localhost:5432/ciclocontable
   ```
3. When running `python run.py`, the backend checks if core tables exist. If empty, it automatically executes `BaseDatos/schema.sql`.

#### Option B: Standalone CLI
1. Create the physical database as a PostgreSQL superuser:
   ```bash
   psql -U postgres -f BaseDatos/init_database.sql
   ```
2. Run the database migration script:
   ```bash
   cd backend
   python init_db.py
   ```

---

### Step 2: Backend Setup

1. Open a terminal and navigate to `backend`:
   ```bash
   cd backend
   ```
2. Create and activate a Python virtual environment:
   ```bash
   python -m venv venv
   # On Windows:
   venv\Scripts\activate
   # On Linux/macOS:
   source venv/bin/activate
   ```
3. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```
4. Copy the environment template:
   ```bash
   cp .env.example .env
   ```
5. Run the backend development server:
   ```bash
   python run.py
   ```
   The API will be available at `http://localhost:5000`.

---

### Step 3: Frontend Setup

1. Open a second terminal and navigate to `frontend`:
   ```bash
   cd frontend
   ```
2. Install npm dependencies:
   ```bash
   npm install
   ```
3. Copy the environment template:
   ```bash
   cp .env.example .env
   ```
4. Start the frontend development server:
   ```bash
   npm run dev
   ```
5. Open your web browser at `http://localhost:5173`.

---

## 5. Default Credentials

The database seed provisions the following administrator accounts:

- **Email**: `admin@ciclocontable.com`
- **Role**: `Administrador`
- **Password**: `admin123` (or system default)

Additional provisioned administrator:
- **Email**: `carlosquishpe2002@gmail.com`
- **Role**: `Administrador`

---

## 6. Key API Endpoints

| Module | Method | Path | Description |
|---|---|---|---|
| Authentication | POST | `/api/auth/login` | User login, returns access JWT |
| Authentication | POST | `/api/auth/register` | User self-registration |
| Profile | GET | `/api/auth/me` | Current authenticated user profile |
| Companies | GET | `/api/empresas` | List all companies |
| Companies | POST | `/api/empresas` | Create a company record |
| Fiscal Periods | GET | `/api/periodos/:empresa_id` | List periods for a company |
| Financial Statements | POST | `/api/cargas/upload` | Upload and process statement file |
| Analysis | GET | `/api/analisis/ratios/:carga_id` | Get calculated financial indicators |
| Fraud Detection | GET | `/api/analisis/fraude/:carga_id` | Get ML fraud classification and probability |
| Alerts | GET | `/api/alertas` | Operational audit alerts list |

---

## 7. License

This project is licensed under the ISC License.
