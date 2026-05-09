# 📊 Sistema de Analisis de Estados Financieros & Detección de Fraude

Este proyecto es una plataforma web avanzada diseñada para el análisis financiero y la detección de fraudes mediante inteligencia artificial (Machine Learning).

---

## 🚀 Tecnologías 

El sistema emplea una arquitectura moderna:

### Frontend (User Experience)
*   **Core:** [React 18](https://react.dev/) + [TypeScript](https://www.typescriptlang.org/)
*   **Build Tool:** [Vite](https://vitejs.dev/)
*   **Design System:** [Tailwind CSS](https://tailwindcss.com/) + [Shadcn/UI](https://ui.shadcn.com/)
*   **Visualizaciones:** Recharts (Gráficos dinámicos) y SVG personalizados para dashboards ejecutivos.
*   **Estado & Datos:** TanStack Query para sincronización eficiente con la API.
*   **Iconografía:** Lucide React para una interfaz intuitiva y premium.

### Backend (Inteligencia & API)
*   **Core:** [Python 3](https://www.python.org/) + [Flask](https://flask.palletsprojects.com/)
*   **Base de Datos:** [PostgreSQL](https://www.postgresql.org/) con SQLAlchemy ORM.
*   **Machine Learning:** [Scikit-Learn](https://scikit-learn.org/) para predicción de fraude basada en ratios financieros.
*   **Seguridad:** Autenticación robusta con JWT (JSON Web Tokens) y Google OAuth 2.0.
*   **Procesamiento:** ETL dinámico para archivos Excel (.xlsx) y CSV.

---

## 🗄️ Arquitectura de Datos y ML

El sistema trasciende la contabilidad tradicional integrando:
*   **Detección de Fraude en Tiempo Real:** Análisis automático de estados financieros cargados para identificar anomalías.
*   **Flujo de Alertas Operativas:** Sistema de estados para alertas detectadas.
*   **Notificaciones Inteligentes:** Sistema de notificaciones en tiempo real para usuarios administrativos sobre riesgos detectados.

---

## 🛠️ Guía de Instalación y Despliegue

### 1. Requisitos Previos
*   **Node.js** v18+
*   **Python** 3.9+
*   **PostgreSQL** (Servidor activo)

### 2. Preparación de la Base de Datos
1.  Cree una base de datos en PostgreSQL llamada `ciclocontable`.
2.  Ejecute el script de estructura inicial `Base de Datos.sql` o el contenido de `Base_Datos_Postgres_Final.txt`.


### 3. Configuración del Backend
1.  Acceda al directorio: `cd backend`
2.  Cree un entorno virtual:
    ```bash
    python -m venv .venv
    # Activar en Windows:
    .\.venv\Scripts\activate
    ```
3.  Instale las dependencias:
    ```bash
    pip install -r requirements.txt
    ```
4.  Configure su archivo `.env` en `/backend`:
    ```env
    DATABASE_URL=postgresql://tu_usuario:tu_password@localhost:5432/ciclo_contable_db
    SECRET_KEY=tu_clave_secreta_para_jwt
    # Opcionales para OAuth y Correo:
    GOOGLE_OAUTH_CLIENT_ID=...
    GOOGLE_OAUTH_CLIENT_SECRET=...
    ```
5.  Inicie el servidor:
    ```bash
    python run.py
    ```

### 4. Configuración del Frontend
1.  Acceda al directorio: `cd Frontend`
2.  Instale los módulos de node:
    ```bash
    npm install
    ```
3.  Inicie la aplicación en modo desarrollo:
    ```bash
    npm run dev
    ```

---

## 📱 Funcionalidades Clave

*   **Dashboard Ejecutivo:** Visualización en tiempo real de la distribución de fraudes, empresas de mayor riesgo y métricas de carga.
*   **Carga Inteligente:** Importación de estados financieros con validación automática de integridad contable.
*   **Gestión de Alertas:** Panel centralizado para auditores donde pueden investigar y resolver hallazgos de fraude.
*   **Centro de Notificaciones:** Sistema con contador dinámico y previsualización de riesgos urgentes detectados por el motor de ML.
*   **Seguridad Multicapa:** Roles de usuario (Administrador, Auditor, Contador) con permisos granulares.

---

## 📂 Estructura de Directorios
```text
.
├── backend/                # Lógica del servidor, ML y API Flask
│   ├── app/                # Rutas, Modelos y Controladores
│   ├── ml_models/          # Modelos predictivos entrenados (.pkl)
│   └── requirements.txt    # Librerías Python
├── Frontend/               # Interfaz de usuario en React + Vite
│   ├── src/                # Componentes, Páginas y Servicios API
│   └── tailwind.config.ts  # Configuración visual del tema
└── docs/                   # Documentación adicional y diagramas
```

---
*Hecho por Risk Keep :3*
