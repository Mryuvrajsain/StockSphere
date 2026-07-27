# 1. Decoupled Multi-Tenant Architecture (Next.js 15 + Django REST + FastAPI)

* **Status**: Accepted
* **Date**: 2026-07-27
* **Context**: StockSphere requires multi-tenancy, high-performance UI, role-based access control (RBAC), and AI-assisted demand forecasting for B2B inventory management.

## Context and Problem Statement

Building a modern multi-tenant inventory platform requires balancing:
1. Strict data isolation between competing tenant organizations.
2. Fast, responsive dashboard UI with server-side rendering capability.
3. Isolated CPU-heavy AI demand forecasting without blocking core database transactions.
4. Independent deployment pipelines for frontend, backend API, and AI microservices.

## Decision Drivers

- **Security & Data Isolation**: Tenant scoping must be enforced at the ORM layer (`organization_id` scoping).
- **Maintainability & Separation of Concerns**: Decoupled REST frontend and backend microservices.
- **AI Microservice Independence**: FastAPI for lightweight Python ML inference.
- **Developer Velocity**: Next.js 15 App Router + TypeScript + Tailwind CSS for rich component UI.

## Considered Options

1. **Monolithic Django Templates**: Single server rendering HTML templates.
2. **Next.js Full-Stack Server Functions**: Next.js doing both frontend and database operations.
3. **Decoupled Architecture (Selected)**: Next.js 15 App Router Frontend + Django 5 REST Framework + FastAPI AI Service + PostgreSQL + Redis/Celery.

## Decision Outcome

Option 3 (**Decoupled Architecture**) was selected.

### System Components

```
                               ┌─────────────────────────┐
                               │   Next.js 15 Frontend   │
                               │   (Vercel App Router)   │
                               └────────────┬────────────┘
                                            │ HTTP / REST (JWT)
                                            ▼
                               ┌─────────────────────────┐
                               │   Django 5 REST API     │
                               │   (Render / Gunicorn)   │
                               └─────┬────────────┬──────┘
                                     │            │
                     ┌───────────────┴┐          ┌┴───────────────┐
                     ▼                ▼          ▼                ▼
              ┌─────────────┐  ┌───────────┐ ┌──────┐     ┌──────────────┐
              │ PostgreSQL  │  │   Redis   │ │Celery│     │ FastAPI AI   │
              │ (Data Store)│  │(Cache/MQ) │ │Worker│     │ Service      │
              └─────────────┘  └───────────┘ └──────┘     └──────────────┘
```

### Multi-Tenancy Design

- All tenant database models inherit from `OrgScopedModel`.
- Tenant context is passed via `X-Organization-Id` request headers and validated against `OrgMembership` permissions.
- QuerySets automatically scope queries to the active organization ID.

## Consequences

### Positive
- Strict separation of frontend rendering and backend business logic.
- AI forecasting service runs independently without impacting core order processing.
- Multi-tenancy enforced consistently across all endpoints.

### Negative
- Requires managing CORS configuration for cross-origin API calls across Vercel and Render environments.
