# ADR-002 — Django + Django REST Framework for the backend

**Status:** Accepted · **Date:** 2026-12-03

## Context
The pitch proposes "Django REST Framework (or FastAPI)". The backend needs relational modelling of lots and events, strong constraints, an admin UI for onboarding/support (white-glove setup), auth, CSV import, and Python spreadsheet generation.

## Decision
Use **Django 5 + DRF**, with drf-spectacular for OpenAPI, Celery for jobs and openpyxl for XLSX.

## Alternatives
- **FastAPI + SQLAlchemy**: faster raw I/O and nicer typing, but no built-in admin, auth or migrations ecosystem, so more code for a small team. Rejected for the MVP.
- **Node/NestJS**: same language as the front-end, but weaker Python data and spreadsheet tooling. Rejected.

## Consequences
+ The admin panel comes free for support and onboarding. + Mature auth, migrations and testing.
− Must keep domain logic out of Django models and views (Law D-4) to stay testable. − Async exports must run in Celery, not in the request thread.
