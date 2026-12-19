# StockSphere context

## Purpose and architecture
Multi-tenant inventory application. `frontend/` is Next.js 15; `backend/` is Django REST Framework; `ai-service/` is FastAPI. Local composition uses PostgreSQL, Redis, and Docker Compose. The repository has a Render Blueprint in `render.yaml` and a public Vercel frontend URL in `README.md`.

## Verified state (2026-12-19)
- Source: `https://github.com/Mryuvrajsain/StockSphere`, branch `main`. Commit `3affc7d` configured the free deployment; the current security fix and context update are pending push.
- The user's Render workspace has free web services for Django (`https://stocksphere-backend-8ekq.onrender.com`) and FastAPI (`https://stocksphere-ai-service.onrender.com`), plus one free Key Value instance. Both services were live after their shared service key was rotated on 2026-12-19. An additional duplicate AI service exists.
- The backend uses the existing Neon Free project `StockSphere` in Ohio, database `neondb`. A primary compute endpoint was restored and Django migrations applied. A login attempt with invalid credentials returned the expected 401, the frontend-origin CORS preflight returned 200, and FastAPI `/health` returned 200. The Neon project has no fixed 30-day expiry, but Free usage caps apply.
- The Vercel production frontend is `https://stock-sphere-lake-nine.vercel.app`; the latest redeploy was Ready on 2026-12-19. Its live login JavaScript contained `https://stocksphere-backend-8ekq.onrender.com/api/v1`. The live registration form is `/register-org`. No application owner credentials were created during deployment; the user should register an owner email and password there.
- A free Render PostgreSQL `stocksphere-db` was created on 2026-12-19 but is unused by the app and expires on 2027-01-18. Render's free web service local files are ephemeral.

## Deployment decision
The user chose the existing Neon Free database for a longer-lived free demo. `render.yaml` keeps PostgreSQL credentials in Render environment variables instead of referencing a Render database, restricts Django's allowed host, and points the AI service to the actual backend URL. No credentials belong in this repository. The frontend API URL is configured in Vercel for Production and Preview.

## Open work
- A public organization registration path could previously reset an existing user's password. `backend/apps/accounts/services.py` now rejects any existing owner email, and a regression test passed locally (3 account tests passed). Push and verify the backend deploy containing this fix before inviting app signup.
- The user must create their own application owner login via `/register-org`; existing platform passwords cannot be retrieved from the deployment.
- If a full AI forecast is needed, verify a real inventory flow after an owner account and data are available. The duplicate AI service and unused Render PostgreSQL can be cleaned up later if the user authorizes deletion.
