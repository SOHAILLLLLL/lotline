# Architecture Decision Records

Format: Context → Decision → Alternatives → Consequences. Status: `Proposed` | `Accepted` | `Superseded by ADR-xxx`.
Create a new ADR (next number) for any choice between real alternatives (Law A-6). Never edit the decision of an Accepted ADR; supersede it.

| ADR | Title | Status |
|---|---|---|
| [ADR-001](ADR-001-per-facility-tenancy-and-pricing.md) | Facility is the tenancy and billing unit; unlimited workers | Accepted |
| [ADR-002](ADR-002-django-drf-backend.md) | Django + DRF for the backend (over FastAPI) | Accepted |
| [ADR-003](ADR-003-offline-first-sqlite-outbox.md) | Offline-first with Expo SQLite + outbox (over WatermelonDB) | Accepted |
| [ADR-004](ADR-004-llm-ocr-fallback.md) | LLM vision OCR only as an opt-in fallback, provider-agnostic | Accepted |
| [ADR-005](ADR-005-append-only-compliance-records.md) | Append-only compliance records with DB enforcement | Accepted |
| ADR-006 | Tenancy enforcement: ORM manager + Postgres RLS | To write. The app layer exists since M0 (`FacilityOwnedModel`, `FacilityScopedAPIView`, token-derived facility); RLS is pending |
| ADR-007 | Hosting provider choice (Q-12) | To write in Phase 2 |
| [ADR-008](ADR-008-web-session-storage.md) | Dashboard session: access token in memory, refresh token in sessionStorage, strict CSP | Accepted |
