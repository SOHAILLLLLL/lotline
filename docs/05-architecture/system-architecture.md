# System Architecture

## 1. Context diagram

```
   ┌──────────────┐        ┌──────────────────────┐
   │ Dock worker  │        │ Owner / Manager      │
   │ (phone app)  │        │ (web dashboard)      │
   └──────┬───────┘        └──────────┬───────────┘
          │ HTTPS (when online)       │ HTTPS
          ▼                           ▼
   ┌──────────────────────────────────────────────┐
   │            LotLine API (Django/DRF)           │
   │  auth · sync · reference data · trace · export│
   └───┬───────────┬──────────────┬───────────┬────┘
       │           │              │           │
       ▼           ▼              ▼           ▼
  PostgreSQL   Object storage   Job queue   LLM vision API (optional,
  (records)    (photos, exports) (Celery)   fallback OCR only)
                                              
  External: FDA investigator ← receives exported XLSX/CSV (download/email)
```

## 2. Mobile app internals

```
VisionCamera ──frames──▶ ML Kit (barcode + text) ──▶ Recognizer
                                                      │ (GS1 parse, TLC normalize, product match)
                                                      ▼
                                             Batch screen (UI state)
                                                      │ worker confirms "Finish"
                                                      ▼
                         SQLite (single transaction): batch + events + captures + outbox rows
                                                      │  ← beep/haptic ONLY after commit (Law B-2)
                                                      ▼
                                   Sync worker (NetInfo + AppState + background fetch)
                                     ├─ POST /sync/push  (events, idempotent)
                                     ├─ PUT presigned URL (photos, independent queue)
                                     └─ GET  /sync/pull  (partners, products, lots cache)
```

**Key properties**
- **Network is never on the scan critical path.**
- **Outbox pattern**: each committed record creates an outbox row. The sync worker sends rows in order of creation and marks them `synced` on a 2xx response containing the server ids. Retries use exponential backoff with jitter.
- **Idempotency**: `client_event_id` = UUIDv7 generated on the device, with a unique constraint on the server. A duplicate push returns the existing record (200), not an error.
- **Local lot cache** for auto-linkage offline: all lots received in the last 90 days plus any lot still referenced as open (Q-13), plus lots received on this device that have not synced yet.
- **Drafts**: in-progress batch state is persisted to SQLite on every change (crash-safe).
- **Device registration**: each install gets a `device_id` plus a device short-code used in offline Auto-TLC generation to avoid collisions.

## 3. Backend internals (Django apps)

| App | Responsibility |
|---|---|
| `accounts` | Users, roles, PIN auth, devices, sessions |
| `facilities` | Organization, facility, timezone, POC, entitlements |
| `partners` | Partners + locations, CSV import |
| `products` | Products, FTL categories, GTIN/aliases, CSV import |
| `traceability` | Lots, batches, CTE events, scan captures, corrections, linkage (the **domain core**: pure functions in `traceability/domain/`) |
| `sync` | Push/pull endpoints, idempotency, conflict handling, cursor pagination |
| `exports` | Export jobs, FDA spreadsheet builder (pure), storage, history, email |
| `media` | Presigned upload/download URLs, photo metadata |
| `ocr` | `LabelExtractor` interface + provider adapters (LLM fallback) |
| `audit` | Append-only audit log of security- and compliance-relevant actions |

**Layering:** `views/serializers` → `services` (transactions, authz) → `domain` (pure, no Django imports) → `repositories/models`. Tenancy is enforced in a single `FacilityScopedManager` and request middleware, with Postgres RLS as a second layer (ADR-006, to be written in Phase 2).

## 4. Data flow — receive → ship → audit

1. **Receive (offline):** the device writes a `cte_batch` (RECEIVE, supplier, doc), the `cte_events` (one per TLC line), the `scan_captures` and the outbox entries. New `traceability_lots` are created locally (or matched).
2. **Sync:** push → server validates (schema, tenancy, referential integrity, KDE completeness → flags) → inserts in one transaction → returns server ids + flags. Photos upload separately.
3. **Ship (offline):** outbound scans are normalized → looked up in the local lot cache → the event links `lot_id` (exact match) or is flagged `unlinked_lot`.
4. **Server-side re-linkage:** on push, the server **re-runs linkage** against the authoritative lot table. If it finds a match the device didn't have, it records a *linkage resolution* (a separate row, not an edit; see data model) and clears the flag.
5. **Audit:** the dashboard queries events with filters → trace view (recursive over lot → events) → export job builds rows via the **same row-builder** used by the trace view (one source of truth) → XLSX/CSV stored + logged.

## 5. Conflict & ordering rules
- Events are immutable, so there are **no update conflicts**. The only "conflicts" are duplicates (handled by idempotency) and linkage (handled server-side as above).
- Ordering uses `event_timestamp` (device capture time, UTC) for business meaning, plus `server_received_at` for audit. Skew greater than 5 minutes → flag `clock_skew`.
- Reference data (partners/products) is last-writer-wins on the server and edited only on the dashboard. Devices only read it.

## 6. Security architecture (summary — see `07-quality/security-and-privacy.md`)
- JWT access tokens (short-lived) + refresh tokens bound to a device. The worker PIN unlocks a device session.
- All tenant data is scoped by `facility_id`. Object storage keys are prefixed `org/{org_id}/facility/{facility_id}/…`. Presigned URLs live ≤ 15 min.
- The LLM fallback receives a cropped label image only. Provider calls are logged with request id and no PII.

## 7. Deployment topology (MVP)
- 1 API service (autoscaled containers), 1 worker service (Celery), managed Postgres (HA optional at pilot), Redis, object storage bucket(s), static hosting/CDN for the web app, EAS for mobile builds/updates.
- Environments: `dev` (local docker-compose), `staging` (pilot-like with synthetic data), `prod`.
