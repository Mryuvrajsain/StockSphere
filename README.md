# StockSphere — Inventory, in full view.

A production-grade, multi-tenant B2B Inventory Management System built with **Next.js 15 (App Router)**, **Django 5 REST Framework**, **FastAPI AI Microservice**, **PostgreSQL 16**, **Redis**, **Celery**, and **Docker Compose**.

---

## 🚀 Key Features

- **Multi-Tenancy & Multi-Store**: Strict organization isolation (`organization` FK scoping on all queries) with active store/warehouse context switching.
- **Role-Based Access Control (RBAC)**: Customizable permission matrix supporting 7 default roles (Org Owner, Org Admin, Store Manager, Purchase Staff, Sales Staff, Inventory Staff, Auditor).
- **Service-Layer Purchase & Sales Pipeline**:
  - **Purchase Orders (PO)**: State machine (`Draft → Submitted → Approved → Ordered → Received → Closed`) with automatic stock ledger credit upon receiving.
  - **Sales Orders (SO)**: State machine (`Draft → Confirmed → Packed → Shipped → Delivered → Closed`) with stock reservation (`quantity_reserved`) on `Confirmed` and ledger debit on `Shipped`.
- **RMA (Returns & Warranty)**: Returns workflow linked to origin orders (`Requested → Approved → Received → Inspected → Resolved → Closed`) with automated restocking ledger entries.
- **AI Reorder Demand Forecasting**: FastAPI microservice endpoint (`POST /forecast/reorder-suggestions`) computing moving averages over sales ledger deltas to forecast stockouts and suggest 1-click draft purchase orders.
- **Immutable Stock Ledger**: Append-only `StockLedgerEntry` tracking every movement with reason codes and user audit trails.

---

## 🏗 System Architecture

```
                               ┌─────────────────────────┐
                               │   Next.js 15 Frontend   │
                               │   (Port 3000 / Nginx)   │
                               └────────────┬────────────┘
                                            │ HTTP / REST (JWT)
                                            ▼
                               ┌─────────────────────────┐
                               │   Django 5 REST API     │
                               │   (Port 8000 / Gunicorn)│
                               └─────┬────────────┬──────┘
                                     │            │
                     ┌───────────────┴┐          ┌┴───────────────┐
                     ▼                ▼          ▼                ▼
              ┌─────────────┐  ┌───────────┐ ┌──────┐     ┌──────────────┐
              ┌ PostgreSQL  │  │   Redis   │ │Celery│     │ FastAPI AI   │
              │ (Port 5432) │  │(Port 6379)│ │Worker│     │ Service      │
              └─────────────┘  └───────────┘ └──────┘     │ (Port 8001)  │
                                                          └──────────────┘
```

---

## 🛠 Quick Start with Docker Compose

### 1. Clone & Setup Environment
```bash
cp .env.example .env
```

### 2. Boot Containers
```bash
docker-compose up -d --build
```

### 3. Run Database Migrations & Seed Demo Data
```bash
docker-compose exec backend python manage.py migrate
docker-compose exec backend python scripts/seed_demo_data.py
```

### 4. Access Services
- **Web Application**: `http://localhost:3000`
- **Django REST API**: `http://localhost:8000/api/v1/`
- **Swagger OpenAPI Docs**: `http://localhost:8000/api/docs/`
- **FastAPI AI Microservice**: `http://localhost:8001/docs/`

---

## 🔑 Demo Credentials

All seeded demo accounts share the password: `Password123!`

| Role | Email | Scope |
|---|---|---|
| **Org Owner** | `owner@demo.com` | Full Control |
| **Store Manager** | `manager@demo.com` | Store Operations |
| **Purchase Staff** | `purchase@demo.com` | Procurement & POs |
| **Sales Staff** | `sales@demo.com` | Sales & Order Fulfillment |
| **Inventory Staff** | `inventory@demo.com` | Transfers & Adjustments |
| **Auditor** | `auditor@demo.com` | Read-only Reports |

---

## 🧪 Testing

### Backend Unit & Integration Tests (pytest-django)
```bash
cd backend
pytest
```

### Frontend Unit Tests
```bash
cd frontend
npm test
```

### Playwright E2E Test
```bash
cd frontend
npx playwright test
```
