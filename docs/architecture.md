# Architecture and Technical Specification

## 1. System Overview

The Financial Statement Analysis & Fraud Detection System (Ciclo Contable) is an enterprise web application designed to automate financial statement intake (Balance Sheet and Income Statement), calculate multi-dimensional financial ratios, detect potential corporate fraud using trained Machine Learning models (Random Forest, XGBoost), and provide interactive diagnostic reports and operational audit alerts.

```
+-------------------------------------------------------------------+
|                        Client Layer                               |
|        React 18 + Vite + TypeScript (Tailwind CSS, Shadcn/UI)     |
+---------------------------------+---------------------------------+
                                  |
                           HTTP / REST API (JWT)
                                  |
+---------------------------------v---------------------------------+
|                        API & Processing Gateway                   |
|       Python 3.9+ / Flask (SQLAlchemy ORM, Scikit-Learn, XGBoost) |
+---------------------------------+---------------------------------+
                                  |
                           SQLAlchemy Engine
                                  |
+---------------------------------v---------------------------------+
|                       Database Engine                             |
|       PostgreSQL 12+ (6 Schemas: seguridad, empresas,             |
|       financiero, analisis, machine_learning, auditoria)          |
+-------------------------------------------------------------------+
```

---

## 2. High-Level Architecture Diagram

```mermaid
flowchart TD
    subgraph Client["Frontend Client (React 18 + Vite)"]
        UI["Tailwind CSS + Shadcn UI Components"]
        Router["React Router DOM (Protected Routes)"]
        State["TanStack React Query + Contexts"]
        HTTP["Axios Client with JWT Interceptors"]
        UI --> State
        State --> HTTP
        Router --> UI
    end

    subgraph Backend["API Server (Flask / Python)"]
        AppFactory["Application Factory (app/__init__.py)"]
        AuthModule["Authentication & RBAC (Flask-JWT-Extended)"]
        Controllers["Controllers (Empresas, Finanzas, Cargas, Analisis)"]
        ETL["Financial ETL Processor (openpyxl, pandas)"]
        ML["Machine Learning Engine (RandomForest, XGBoost)"]
        ORM["SQLAlchemy Models"]

        AppFactory --> AuthModule
        AuthModule --> Controllers
        Controllers --> ETL
        Controllers --> ML
        Controllers --> ORM
        ETL --> ORM
        ML --> ORM
    end

    subgraph Database["PostgreSQL 12+ Multi-Schema"]
        S_Seguridad["Schema: seguridad\n(usuarios, roles, sesiones)"]
        S_Empresas["Schema: empresas\n(empresas, sectores, contactos)"]
        S_Financiero["Schema: financiero\n(cargas, estado_situacion, estado_resultados)"]
        S_Analisis["Schema: analisis\n(ratios_financieros, reportes)"]
        S_ML["Schema: machine_learning\n(modelos, resultados_fraude, alertas)"]
        S_Auditoria["Schema: auditoria\n(logs, historial_cambios)"]
    end

    HTTP -->|JSON / Bearer JWT| Controllers
    ORM --> S_Seguridad
    ORM --> S_Empresas
    ORM --> S_Financiero
    ORM --> S_Analisis
    ORM --> S_ML
    ORM --> S_Auditoria
```

---

## 3. Authentication & Session Flow

The platform supports both credentials-based authentication with salted scrypt hashing and optional Google OAuth 2.0.

```mermaid
sequenceDiagram
    autonumber
    actor User as Corporate Auditor / Analyst
    participant Client as React Client
    participant API as Flask API (/api/auth)
    participant DB as PostgreSQL Database

    User->>Client: Enters email and password
    Client->>API: POST /api/auth/login { email, password }
    API->>DB: Query seguridad.usuarios by email
    DB-->>API: Returns user record with scrypt password hash
    API->>API: Verify password with werkzeug.security
    alt Invalid Credentials
        API->>DB: Increment intentos_fallidos
        API-->>Client: 401 Unauthorized { error: "Credenciales invalidas" }
        Client-->>User: Display error message
    else Successful Login
        API->>DB: Reset intentos_fallidos, record sesion in seguridad.sesiones
        API->>API: Generate JWT access token (12 hours expiration)
        API-->>Client: 200 OK { access_token, user: { id, nombre, email, rol } }
        Client->>Client: Stores token in localStorage
        Client-->>User: Redirects to Executive Dashboard
    end

    Note over Client,API: Authenticated API Requests
    Client->>API: GET /api/empresas (Header: Authorization: Bearer <token>)
    API->>API: Validate JWT signature & claims
    API->>DB: Fetch authorized company records
    DB-->>API: Data rows
    API-->>Client: 200 OK [companies]
```

---

## 4. Financial ETL and Machine Learning Pipeline

```mermaid
flowchart LR
    Upload["Excel / CSV File Upload\n(.xlsx, .csv)"] --> Validation["File Structure &\nHash Validation"]
    Validation --> Extraction["ETL Extraction\n(pandas, openpyxl)"]
    Extraction --> Storage["Financial Statements Store\n(estado_situacion, estado_resultados)"]
    Storage --> Ratios["Ratio Computation Engine\n(Liquidity, Solvency, Turnover, Margins)"]
    Ratios --> MLPredict["ML Inference Pipeline\n(Random Forest & XGBoost)"]
    MLPredict --> FraudScore["Fraud Probability &\nRisk Classification"]
    FraudScore --> Alerts["Automated Operational Alerts\n(machine_learning.alertas)"]
    FraudScore --> AIExplain["Rule-Based Risk Explanation\n(explicacion_ia)"]
```

---

## 5. Entity-Relationship Data Model

```mermaid
erDiagram
    ROLES ||--o{ USUARIOS : grants
    USUARIOS ||--o{ SESIONES : opens
    USUARIOS ||--o{ NOTIFICACIONES : receives
    SECTORES ||--o{ EMPRESAS : categorizes
    EMPRESAS ||--o{ CONTACTOS : has
    EMPRESAS ||--o{ PERIODOS_FISCALES : schedules
    EMPRESAS ||--o{ CARGAS : uploads
    PERIODOS_FISCALES ||--o{ CARGAS : defines
    CARGAS ||--|| ESTADO_SITUACION : contains
    CARGAS ||--|| ESTADO_RESULTADOS : contains
    CARGAS ||--|| RATIOS_FINANCIEROS : computes
    CARGAS ||--o{ RESULTADOS_FRAUDE : analyzes
    RESULTADOS_FRAUDE ||--o{ ALERTAS : triggers
    EMPRESAS ||--o{ ALERTAS : targets

    ROLES {
        int rol_id PK
        string nombre
        jsonb permisos
    }

    USUARIOS {
        int usuario_id PK
        string cedula
        string nombre
        string apellido
        string email UK
        string contrasena_hash
        int rol_id FK
        boolean activo
    }

    EMPRESAS {
        int empresa_id PK
        string nombre
        string ruc UK
        int sector_id FK
        string direccion
        string representante_legal
    }

    PERIODOS_FISCALES {
        int periodo_id PK
        int empresa_id FK
        string tipo_periodo
        int año
        int mes
        date fecha_inicio
        date fecha_fin
    }

    CARGAS {
        int carga_id PK
        int usuario_id FK
        int empresa_id FK
        int periodo_id FK
        string nombre_archivo
        string estado
        int progreso
        timestamp fecha_carga
    }

    ESTADO_SITUACION {
        int situacion_id PK
        int carga_id FK
        numeric total_activo_corriente
        numeric total_activo_no_corriente
        numeric total_activos
        numeric total_pasivo_corriente
        numeric total_pasivos
        numeric total_patrimonio
    }

    ESTADO_RESULTADOS {
        int resultado_id PK
        int carga_id FK
        numeric ingresos_actividades_ordinarias
        numeric ganancia_bruta
        numeric ganancia_operativa
        numeric ganancia_antes_impuestos
        numeric ganancia_neta
    }

    RATIOS_FINANCIEROS {
        int ratio_id PK
        int carga_id FK
        numeric ratio_liquidez
        numeric prueba_acida
        numeric ratio_endeudamiento
        numeric roa
        numeric roe
        numeric ebitda
    }

    RESULTADOS_FRAUDE {
        int resultado_id PK
        int carga_id FK
        boolean es_fraude
        numeric probabilidad_fraude
        string nivel_riesgo
        string estado_alerta
    }

    ALERTAS {
        int alerta_id PK
        int empresa_id FK
        int resultado_id FK
        string tipo_alerta
        string severidad
        string titulo
        string estado
    }
```

---

## 6. Core REST API Catalog

| Group | Method | Endpoint | Description |
|---|---|---|---|
| Auth | POST | `/api/auth/login` | Email/password authentication, returns JWT |
| Auth | POST | `/api/auth/register` | New user onboarding |
| Auth | GET | `/api/auth/me` | Fetch authenticated user details |
| Empresas | GET | `/api/empresas` | List all registered companies |
| Empresas | POST | `/api/empresas` | Register a new company |
| Periodos | GET | `/api/periodos/:empresa_id` | List fiscal periods for a company |
| Periodos | POST | `/api/periodos` | Create a new fiscal period |
| Cargas | POST | `/api/cargas/upload` | Upload and process financial statement file |
| Cargas | GET | `/api/cargas/:id` | Check processing status and detected sheets |
| Analisis | GET | `/api/analisis/ratios/:carga_id` | Fetch calculated financial indicators |
| Analisis | GET | `/api/analisis/fraude/:carga_id` | Fetch ML fraud diagnosis and risk score |
| Alertas | GET | `/api/alertas` | List active risk and fraud alerts |
| Dashboard | GET | `/api/dashboard/stats` | High-level metrics for executive dashboard |
