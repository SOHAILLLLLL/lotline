# Roadmap & Backlog

Milestones are vertical slices. Durations are estimates for 1–2 engineers plus agents. Each story references requirement IDs.

## Milestones

| M | Name | Goal / demo | Key requirements | Depends on |
|---|---|---|---|---|
| **M0** | Foundations | Monorepo, CI, docker-compose, Django skeleton, Expo dev build, web shell, auth for owner + worker PIN, facility setup | FR-ADM-01, -03, -04; NFR-SEC-01/02 | Phase 2 exit |
| **M1** | Reference data | Partners/locations, products/FTL, CSV import, sync pull | FR-ADM-02, FR-SYNC-02 | M0 |
| **M2** | Receive offline | Camera scanning (barcode + on-device OCR), batch mode, Auto-TLC, receive flow, SQLite outbox, push sync, photos | FR-SCAN-01..03, -05, -06; FR-TLC-01, -03; FR-RCV-*; FR-SYNC-01, -03, -04; FR-DOC-01 | M1, spike S1/S2 |
| **M3** | Ship + linkage | Ship flow, offline auto-linkage, unlinked flags, server re-linkage | FR-SHP-*; | M2 |
| **M4** | Dashboard | Event table + filters, search, lot trace, review queue, corrections | FR-DSH-01..04; FR-COR-01 | M3 |
| **M5** | FDA export | XLSX/CSV export, cover sheet, golden tests, export history, retention policies | FR-EXP-01..05, -07; NFR-RET-01; NFR-PERF-03 | M4, Q-02 resolved |
| **M6** | Pilot hardening | Chaos and perf campaigns, LLM OCR fallback (flagged), label printing, Traceability Plan draft, entitlements, observability, deploy | FR-SCAN-04, FR-TLC-02, FR-PLAN-01, FR-BIL-01, FR-EXP-06, FR-SHP-06, FR-DSH-05 | M5 |
| Post-MVP | Growth | QuickBooks Online sync, Spanish UI, multi-site + transfers, recall simulator, Transformation CTE, supplier ASN import | P2 list | Pilot learnings |

## Backlog — M0/M1 stories

**M0 status (2026-12-04):** all M0 stories built; open follow-ups are Postgres RLS (ADR-006), DB-role privileges, the Docker image check and the real-phone test (MT-01). ✅ done · 🟡 partial · ⬜ not started.

| ID | Story | Req | Status / notes |
|---|---|---|---|
| M0-01 | Monorepo (pnpm + uv), lint/format/type configs, pre-commit, GitHub Actions CI | NFR-MAINT-01 | ✅ `Makefile`, `.github/workflows/ci.yml`, `.pre-commit-config.yaml` |
| M0-02 | docker-compose for local dev | — | 🟡 Postgres + API only. Redis, MinIO and the worker are added with their first feature (M2 photos, M5 exports), per Law D-3. Image build not yet verified (no Docker daemon in the build session) |
| M0-03 | Django project + apps skeleton; settings by env; health endpoint | — | ✅ `GET /api/v1/health` |
| M0-04 | Org/facility/user/role/device models + migrations + admin | FR-ADM-01, -04 | ✅ |
| M0-05 | Owner auth (email+password, JWT) + facility setup API + web wizard | FR-ADM-01 | ✅ API (signup, login, refresh/rotate, logout, facility GET/PATCH) + `apps/web` dashboard: sign-up, sign-in (with warehouse choice), facility profile (owner edits, manager read-only), team (add workers/managers, one-time PIN, deactivate, reset PIN), phones (list, disconnect). Verified with 57 Vitest tests and a Playwright run against the real API |
| M0-06 | Device registration + worker phone+PIN login (Argon2id, lockout) | FR-ADM-03 | ✅ including PIN reset, per-facility deactivation, device revoke |
| M0-07 | Facility-scoped manager + middleware + cross-tenant tests | NFR-SEC-02, Law B-7 | ✅ app layer. Postgres RLS ⬜ (ADR-006) |
| M0-08 | Append-only DB triggers + privileges for compliance tables | FR-COR-01 AC1, ADR-005 | 🟡 trigger helper + `audit_log` enforced and tested. Applied to CTE tables when they arrive (M2). DB-role privileges ⬜ (infra) |
| M0-09 | OpenAPI generation + TS client package + contract test in CI | — | ✅ `packages/contracts` (openapi.yaml → types → typed client); drift checks for both |
| M0-10 | Expo app shell: i18n, theme tokens (glove sizes), navigation, PIN screen, SQLite + Drizzle | NFR-UX-01, NFR-I18N-01 | ✅ `apps/mobile` (Expo SDK 58, Expo Router). Phone setup, worker PIN login, home; keystore secrets; tested tokens (AAA contrast, ≥ 56/64 dp); i18n lint rule. Verified with Jest + Metro Android bundle + browser preview against the real API. Real-phone test: ⬜ **[MT-01](../07-quality/manual-test-checklist.md#mt-01--dock-app-on-a-real-phone-m0-10)** (founder, before M2) |
| M0-11 | Shared test vectors + TS & Python normalizer/parser | Law B-3 | ✅ `packages/contracts/test-vectors`, `packages/domain-ts`, `services/api/traceability/domain`; spec in `domain-rules.md` |
| M1-01 | Partner + location CRUD API/web | FR-ADM-02, -05 | |
| M1-02 | Product + FTL category + aliases CRUD | FR-ADM-02 | FTL enum from regulatory doc |
| M1-03 | CSV import (mapping, preview, row errors, idempotent re-import) | FR-ADM-02 | QuickBooks sample files |
| M1-04 | `/sync/pull` incremental + device cache tables | FR-SYNC-02 | |
| M1-05 | Mobile partner picker (recent/frequent, search) | FR-RCV-01 | ≤ 2 taps |

Later milestones are broken into stories at the start of each milestone (Phase 3 planning) using the same format.
