# StockSphere context

## Purpose and architecture
Multi-tenant inventory application. `frontend/` is Next.js 15; `backend/` is Django REST Framework; `ai-service/` is FastAPI. Local composition uses PostgreSQL, Redis, and Docker Compose. The repository has a Render Blueprint in `render.yaml` and a public Vercel frontend URL in `README.md`.

## Verified state (2026-12-19)
- Source: `https://github.com/Mryuvrajsain/StockSphere`, branch `main`, commit `7cd59a3d1366bf358a1cfec49a703de5b12227c3` at inspection.
- The user's Render workspace has free web services for Django (`https://stocksphere-backend-8ekq.onrender.com`) and FastAPI (`https://stocksphere-ai-service.onrender.com`), plus one free Key Value instance. Their latest Render deploys were marked `live` on 2026-08-23. An additional duplicate AI service exists. No Render PostgreSQL instance was listed.
- HTTP checks returned 200 for Django API documentation, FastAPI `/health`, and the Vercel frontend page. These checks do not prove database-backed app flows work.
- A free Render PostgreSQL `stocksphere-db` was created on 2026-12-19 but not connected to the app; it expires on 2027-01-18. The existing Neon Free project `StockSphere` in Ohio has a `production` branch and `neondb`; it was archived with no compute. A primary compute endpoint was restored on 2026-12-19. The `public` schema had no tables when checked. Neon Free has no fixed 30-day expiry, but usage caps apply.
- Render's free web service local files are ephemeral. The Vercel frontend's deployed JavaScript pointed to `https://stocksphere-backend.onrender.com/api/v1`, which returned 404. The actual backend is `https://stocksphere-backend-8ekq.onrender.com`; a login POST returned 500 before a usable database connection.

## Deployment decision
The user chose to keep the existing Neon Free database for a longer-lived free demo. `render.yaml` is being changed to keep PostgreSQL credentials in Render environment variables instead of referencing a Render database, restrict Django's allowed host, and point the AI service to the actual backend URL. No credentials belong in this repository.

## Open work
- Connect Render Django to Neon, apply database migrations, and verify database-backed login and registration.
- Correct the Vercel frontend API URL and redeploy, then verify browser-facing flows.
- Align the AI service key with Django if forecasting should use the live inventory API.
- Confirm live deployment status and update this file after changes. This file is local only until committed and pushed.
