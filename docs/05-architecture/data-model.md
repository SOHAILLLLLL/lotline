# Data Model

Expanded from the pitch's simplified tables (`facilities`, `partners`, `products`, `traceability_lots`, `cte_events`). Postgres types are shown; the device SQLite mirrors the subset it needs.

**Conventions:** PK `id` UUID (UUIDv7, sortable). All timestamps are `timestamptz` (UTC). Every tenant table has `facility_id` (FK, indexed). Every row has `created_at` and `created_by_user_id`, plus `device_id` where it originates on a device.

## 1. Entity overview

```
organization 1─* facility 1─* user_facility_role *─1 user
facility 1─* device
facility 1─* partner 1─* partner_location
facility 1─* product 1─* product_alias (GTIN, label text aliases)
facility 1─* traceability_lot *─1 product
                         └─ tlc_source_location (partner_location | facility)
facility 1─* cte_batch (RECEIVE|SHIP, partner_location, reference doc, photos)
cte_batch 1─* cte_event *─1 traceability_lot
cte_event 0..1─ supersedes ─▶ cte_event          (corrections)
cte_event 1─* scan_capture
cte_event 1─* event_flag ; event_flag 0..1─ resolution
cte_event 1─* lot_linkage_resolution              (server re-linkage, append-only)
facility 1─* export_job
audit_log (global, append-only)
```

## 2. Tables

### organization
`id, name, created_at`

### facility
| Column | Type | Notes |
|---|---|---|
| id | uuid | |
| organization_id | uuid FK | |
| code | text unique per org | Short code used in Auto-TLC (e.g., `SFP1`) |
| legal_name, phone | text | Location description |
| street, city, state, postal_code, country | text | `country` default `US` |
| timezone | text | IANA, e.g., `America/Chicago` |
| fda_contact_name, fda_contact_phone, fda_contact_email | text | Traceability POC |
| plan | text | `starter` \| `growth` \| `multisite` |
| created_at | timestamptz | |

### user / user_facility_role / device
- `user`: `id, full_name, email (unique, nullable for workers), phone (E.164, unique, nullable), password (owners/managers; unusable for workers), pin_hash (workers, Argon2id), failed_pin_attempts, pin_locked_until, is_active, is_staff, created_at`; check: email or phone present
- `user_facility_role`: `id, user_id, facility_id, role (owner|manager|dock_worker), is_active (per-facility deactivation), created_at`; unique (user, facility)
- `device`: `id, facility_id, short_code (unique per facility, 3 chars from an alphabet without I/O/0/1), label, platform, app_version, secret_hash (SHA-256 of a 256-bit secret), registered_by, last_seen_at, revoked_at, revoked_by, created_at`. `last_sync_at` arrives with sync (M1)

### partner / partner_location
- `partner`: `id, facility_id, name, type (supplier|customer|both), external_ref (QuickBooks name/id), is_active`
- `partner_location`: `id, partner_id, label, business_name, phone, street, city, state, postal_code, country, is_incomplete (generated: missing phone/address)`

### product / product_alias
- `product`: `id, facility_id, name, description, ftl_category (enum incl. NOT_ON_FTL), default_uom, is_active`
- `product_alias`: `id, product_id, kind (gtin|label_text|supplier_sku), value_normalized`; unique (facility, kind, value)

### traceability_lot (append-only)
| Column | Type | Notes |
|---|---|---|
| id | uuid | |
| facility_id | uuid | |
| tlc_raw | text | Exactly as captured (Law B-3) |
| tlc_normalized | text | Deterministic normalization (trim, uppercase, strip GS1 AI wrappers/FNC1, collapse internal whitespace). **No other changes** |
| product_id | uuid FK nullable | Null → `needs_review` |
| tlc_source_location_id | uuid FK → partner_location nullable | |
| tlc_source_is_facility | bool | True for Auto-TLC |
| tlc_source_reference | text nullable | Alternative to location (e.g., FFRN / URL) |
| assigned_internally | bool | Auto-TLC |
| first_received_event_id | uuid nullable | |
| created_at, created_by_user_id, device_id | | |

Unique: (`facility_id`, `tlc_normalized`, `product_id`, `tlc_source_location_id`). The same code from different sources is a *different lot* (FR-SHP-03 AC2).

### cte_batch (append-only)
`id, facility_id, client_batch_id (unique), event_type (RECEIVE|SHIP), partner_location_id, reference_doc_type (PO|BOL|INVOICE|ASN|OTHER|null), reference_doc_number, started_at, finished_at, created_by_user_id, device_id, server_received_at`

### cte_event (append-only — core compliance record)
| Column | Type | Notes |
|---|---|---|
| id | uuid | |
| facility_id | uuid | |
| client_event_id | uuid **unique** | Idempotency key (Law B-2) |
| batch_id | uuid FK | |
| event_type | enum RECEIVE/SHIP | Denormalized from batch for querying |
| lot_id | uuid FK nullable | Null on SHIP when unlinked |
| tlc_raw, tlc_normalized | text | Always stored even when linked |
| product_id | uuid nullable | |
| quantity | numeric(12,3) > 0 | |
| unit_of_measure | enum (case, lb, kg, each, other) + `uom_other` text | |
| event_timestamp | timestamptz | Device capture time (UTC) |
| server_received_at | timestamptz | |
| supersedes_event_id | uuid FK nullable | Correction chain |
| correction_reason | text | Required if `supersedes_event_id` is set |
| is_void | bool | A correction that cancels an event without a replacement |
| created_by_user_id, device_id, client_app_version | | |

**DB enforcement:** a `BEFORE UPDATE OR DELETE` trigger raises an exception; the app DB role has `INSERT, SELECT` only on this table. Same for `traceability_lot`, `cte_batch`, `scan_capture`, `audit_log`, `lot_linkage_resolution`.

**"Current" view:** `v_current_cte_event` = events that are not superseded by any other event and not void. Exports and trace use this view.

### scan_capture (append-only)
`id, facility_id, event_id, source (barcode|ocr_device|ocr_llm|manual|auto_tlc), symbology, raw_payload, parsed_json, confidence, photo_object_key, captured_at, device_id`

### event_flag / flag_resolution
- `event_flag`: `id, event_id | batch_id, code (needs_review, unlinked_lot, missing_reference_doc, unknown_product, incomplete_location, low_confidence_ocr, clock_skew, qty_exceeds_received), created_at, source (device|server)`
- `flag_resolution`: `id, flag_id, resolution (corrected|acknowledged), correction_event_id nullable, note, resolved_by, resolved_at`

### lot_linkage_resolution (append-only)
`id, event_id, lot_id, method (server_exact_match|manual), created_by (system|user), created_at`. The effective lot for an event = `cte_event.lot_id` or the latest linkage resolution.

### media_object
`id, facility_id, object_key, kind (label_photo|reference_doc|export_file|plan_pdf), sha256, bytes, content_type, uploaded_at, retain_until`

### export_job
`id, facility_id, requested_by, filter_json, format (xlsx|csv), status, row_count, file_object_id, data_sha256, started_at, finished_at, error`

### audit_log (append-only — implemented in M0)
`id, at, actor_user_id, actor_device_id, facility_id, action, target_type, target_id, metadata_json, ip`. The IDs are plain UUIDs, not foreign keys, so nothing can cascade into the log. The table is enforced append-only by `common.db.make_append_only()` (triggers on UPDATE/DELETE/TRUNCATE). Reuse that helper for every compliance table.

## 3. Invariants (each must have a test)
1. `cte_event` rows are never updated or deleted (DB trigger test).
2. `quantity > 0`. A RECEIVE event always has a `lot_id`.
3. Every row's `facility_id` equals its parent's `facility_id` (batch → event → lot).
4. `supersedes_event_id` must reference an event in the same facility, and an event may be superseded at most once (unique on `supersedes_event_id`).
5. `tlc_normalized == normalize(tlc_raw)` (check in service layer + shared test vectors).
6. `media_object.retain_until ≥ created_at + 24 months + 90 days`.

## 4. Key indexes
- `cte_event (facility_id, tlc_normalized)`, `(facility_id, event_timestamp)`, `(facility_id, product_id, event_timestamp)`, `(batch_id)`
- `cte_batch (facility_id, partner_location_id, finished_at)`, `(facility_id, reference_doc_number)`
- `traceability_lot (facility_id, tlc_normalized)`
- Trigram index on `partner.name`, `product.name` for search.
