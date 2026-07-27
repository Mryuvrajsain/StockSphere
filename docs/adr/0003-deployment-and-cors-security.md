# 3. Cross-Origin Deployment Security & CORS Policy Strategy

* **Status**: Accepted
* **Date**: 2026-07-27
* **Context**: Decoupled deployment across Vercel (Frontend) and Render (Backend API) requires secure cross-origin resource sharing (CORS) with support for httpOnly cookies and custom tenant headers (`X-Organization-Id`).

## Context and Problem Statement

When the frontend is hosted at `https://stock-sphere-lake-nine.vercel.app` and backend at `https://stocksphere-backend.onrender.com`:
1. Browsers block cross-origin credentials if wildcard `CORS_ALLOW_ALL_ORIGINS = True` is used alongside `CORS_ALLOW_CREDENTIALS = True`.
2. Django 5 drops requests from external origins if `CSRF_TRUSTED_ORIGINS` is missing.
3. Preflight OPTIONS requests fail if custom headers (`X-Organization-Id`) are not whitelisted.

## Decision Outcome

1. **Middleware Positioning**: `CorsMiddleware` placed as **#1 top middleware** in `MIDDLEWARE` to process OPTIONS preflight requests before any security or auth checks.
2. **Credentialed Origin Matching**: Use explicit `CORS_ALLOWED_ORIGINS` and regex matching (`CORS_ALLOWED_ORIGIN_REGEXES = [r"^https://.*\.vercel\.app$"]`).
3. **CSRF & Header Whitelisting**: Define `CSRF_TRUSTED_ORIGINS` and append `x-organization-id` to `CORS_ALLOW_HEADERS`.

```python
MIDDLEWARE = [
    'corsheaders.middleware.CorsMiddleware',
    'django.middleware.security.SecurityMiddleware',
    ...
]

CORS_ALLOW_CREDENTIALS = True
CORS_ALLOWED_ORIGIN_REGEXES = [r"^https://.*\.vercel\.app$"]
CSRF_TRUSTED_ORIGINS = ['https://*.vercel.app', 'https://*.onrender.com']
```

## Consequences

### Positive
- Full compatibility with Vercel production and preview deployment URLs.
- Secure HTTP-only refresh tokens and custom multi-tenant headers supported.

### Negative
- Origin rules must be maintained if new frontend deployment domains are introduced.
