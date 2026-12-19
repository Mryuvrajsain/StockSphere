# StockSphere context

## Purpose and architecture
Multi-tenant inventory application. `frontend/` is Next.js 15; `backend/` is Django REST Framework; `ai-service/` is FastAPI. Local composition uses PostgreSQL, Redis, and Docker Compose. The repository has a Render Blueprint in `render.yaml` and a public Vercel frontend URL in `README.md`.

## Verified state (2026-12-19)
- Source: `https://github.com/Mryuvrajsain/StockSphere`, branch `main`. Commit `3affc7d` configured the free deployment; commit `7164d89` secured public organization registration.
- The user's Render workspace has free web services for Django (`https://stocksphere-backend-8ekq.onrender.com`) and FastAPI (`https://stocksphere-ai-service.onrender.com`), plus one free Key Value instance. Both services were live after their shared service key was rotated on 2026-12-19. An additional duplicate AI service exists.
- The backend uses the existing Neon Free project `StockSphere` in Ohio, database `neondb`. A primary compute endpoint was restored and Django migrations applied. A login attempt with invalid credentials returned the expected 401, the frontend-origin CORS preflight returned 200, and FastAPI `/health` returned 200. The Neon project has no fixed 30-day expiry, but Free usage caps apply.
- The Vercel production frontend is `https://stock-sphere-lake-nine.vercel.app`. Its live login JavaScript contained `https://stocksphere-backend-8ekq.onrender.com/api/v1`. The user later registered organization `atta` and was logged in as its Org Owner; their password is unknown to this workspace.
- On 2026-12-19, `backend/data/demo_inventory.json` was added with a file-driven management command `seed_dummy_data_file`. It was run once for `atta` via a temporary Render backend build command, then that command was removed. Neon SQL counts verified 12 products, 36 stock items, 4 partners, 4 orders, and 38 ledger entries. The live Catalog and Inventory pages displayed the new records. A local test verified the command only affects the targeted organization and skips repeat seeding.
- A free Render PostgreSQL `stocksphere-db` was created on 2026-12-19 but is unused by the app and expires on 2027-01-18. Render's free web service local files are ephemeral.

## Deployment decision
The user chose the existing Neon Free database for a longer-lived free demo. `render.yaml` keeps PostgreSQL credentials in Render environment variables instead of referencing a Render database, restricts Django's allowed host, and points the AI service to the actual backend URL. No credentials belong in this repository. The frontend API URL is configured in Vercel for Production and Preview.

## Open work
- A public organization registration path could previously reset an existing user's password. `backend/apps/accounts/services.py` rejects existing owner emails; the regression test passed and the secured backend is deployed.
- If a full AI forecast is needed, verify it with the seeded inventory. The duplicate AI service and unused Render PostgreSQL can be cleaned up later if the user authorizes deletion.
