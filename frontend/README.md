# Financial Analysis & Fraud Detection - Frontend Client

Single Page Application (SPA) client for the Financial Statement Analysis and Corporate Fraud Detection System, built with React 18, Vite, TypeScript, Tailwind CSS, and Shadcn UI.

---

## 1. Features

- **Executive Dashboard**: Key performance metrics, active fraud alerts, and company summaries.
- **Financial Statement Explorer**: Visual analysis of Balance Sheets and Income Statements across fiscal periods.
- **Financial Ratios & DuPont Analysis**: Interactive charts and cards detailing liquidity, solvency, and profitability.
- **Machine Learning Fraud Diagnostics**: Fraud probability meters, risk classification, and feature contribution explanations.
- **Company & Period Management**: CRUD for corporate entities and multi-year fiscal calendar configuration.
- **Executive PDF / Excel Export**: One-click generation of audit reports.
- **Role-Based Protected Routing**: Granular access control for Administrators, Auditors, Managers, and Analysts.

---

## 2. Tech Stack

- **Framework**: React 18
- **Build Tool**: Vite 5
- **Language**: TypeScript 5
- **Styling**: Tailwind CSS 3, Shadcn UI (Radix UI primitives)
- **Data Fetching & State**: TanStack React Query 5, Axios
- **Data Visualization**: Recharts
- **Document Export**: jsPDF, html2canvas

---

## 3. Directory Structure

```
frontend/
├── public/                # Static assets, icons, and placeholder SVGs
├── src/
│   ├── components/        # Reusable UI widgets and section views
│   │   ├── analisis/      # Comparative and reporting views
│   │   ├── empresas/      # Company and fiscal period dialogs
│   │   ├── layout/        # App header, sidebar, and breadcrumbs
│   │   └── ui/            # Shadcn UI accessible component library
│   ├── config/            # Role definitions and permissions
│   ├── contexts/          # React contexts (Authentication, Theme)
│   ├── hooks/             # Custom React hooks
│   ├── pages/             # Route views (Dashboard, Login, Carga, etc.)
│   ├── services/          # HTTP API client services
│   ├── types/             # TypeScript interfaces and contracts
│   ├── App.tsx            # Application root router
│   └── main.tsx           # Entry point
├── package.json
├── tailwind.config.ts
├── tsconfig.json
└── vite.config.ts
```

---

## 4. Setup and Installation

### Prerequisites
- Node.js (v18 or higher)
- npm or yarn

### Installation Steps

1. Navigate to the frontend directory:
   ```bash
   cd frontend
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Configure environment:
   Copy `.env.example` to `.env`:
   ```bash
   cp .env.example .env
   ```
   Set `VITE_API_URL` to point to your backend API (`http://localhost:5000` for development).

4. Start development server:
   ```bash
   npm run dev
   ```
   Open `http://localhost:5173` in your browser.

---

## 5. Build for Production

To create an optimized production build:

```bash
npm run build
```

The output will be placed in the `dist/` directory, ready for deployment to Vercel, Netlify, or any static hosting service.
