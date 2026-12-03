# PRD — LotLine MVP (Functional Requirements)

**Scope:** a single-facility wholesaler doing **Receive → Hold → Ship** of FTL foods.
**Priority:** **P0** = MVP must-have · **P1** = pilot should-have · **P2** = post-MVP.
**Format:** each requirement has an ID, a statement, and acceptance criteria (AC) written so they can be tested. Tests must reference the ID.

---

## FR-ADM — Account, Facility & Admin

| ID | P | Requirement | Acceptance criteria |
|---|---|---|---|
| FR-ADM-01 | P0 | Owner can sign up and create an organization and facility with a full location description, timezone and FDA point of contact. | AC1: Facility can't be saved without name, street, city, state, ZIP, phone, timezone and contact name + phone. AC2: The owner role is assigned to the creator. AC3: The facility appears as the "receiving/shipping location" on all events. |
| FR-ADM-02 | P0 | Owner/manager can import **partners** (suppliers/customers) and **products** via CSV (QuickBooks export compatible) or create them manually. Products carry `ftl_category` (or `NOT_ON_FTL`), optional GTIN, and a default UOM. | AC1: Column-mapping step with preview. AC2: Row-level errors are listed with the row number and reason, and valid rows still import. AC3: Re-importing the same file doesn't create duplicates (match on name + address, normalized). AC4: Partners missing phone or address are imported but flagged `incomplete_location`. |
| FR-ADM-03 | P0 | Owner/manager can invite dock workers by name + phone. Workers log in on a registered device with phone + PIN. Workers can switch quickly on a shared phone. | AC1: PIN is 4–6 digits, stored hashed (Argon2id). AC2: 5 failed attempts → 5-minute lockout. AC3: Owner can deactivate a worker; their existing events remain attributed. AC4: Worker switch takes ≤ 2 taps + PIN. |
| FR-ADM-04 | P0 | Roles: `owner`, `manager`, `dock_worker`, with RBAC. | AC1: dock_worker cannot access the dashboard export or settings (API returns 403). AC2: manager can do everything except billing and deleting the facility. |
| FR-ADM-05 | P1 | Owner can manage partner locations (a partner may have multiple addresses). | AC: A batch references a specific `partner_location`. |

## FR-SCAN — Mobile Dock Scanner

| ID | P | Requirement | Acceptance criteria |
|---|---|---|---|
| FR-SCAN-01 | P0 | Camera barcode scanning on-device for **GS1-128, GS1 DataBar, QR, DataMatrix, Code 128, UPC/EAN**. | AC1: Works in airplane mode. AC2: Decodes the GS1 Application Identifiers (01) GTIN, (10) lot/batch, (13) pack date, (17) use-by/expiry, (37) count. AC3: The lot is extracted from AI (10) when present. |
| FR-SCAN-02 | P0 | **On-device OCR** of printed label text to suggest the TLC, product and pack date when no barcode yields a lot. | AC1: Runs offline. AC2: Shows the suggested lot code, highlighted on the photo, for the worker to confirm (Law B-4). AC3: Stores the raw OCR text and confidence. |
| FR-SCAN-03 | P0 | **Rapid-fire batch mode**: continuous scanning without tapping Save per case; scans grouped by TLC with a running count. | AC1: 20 cases scanned with no taps between scans. AC2: Each successful read gives sound + haptic + visual feedback within 1 s (NFR-PERF-01). AC3: The same physical barcode read twice within 2 s is ignored (debounce). A deliberate re-scan of an identical label (same lot, different case) increments the count. AC4: A list shows `product · lot · ×count`. |
| FR-SCAN-04 | P1 | **Fallback AI OCR** (cloud vision LLM) for smudged, wet or torn labels when on-device OCR fails, if the facility enabled it and the device is online. | AC1: Sends only the cropped label image. AC2: Returns structured JSON `{lot_code, pack_date, product_text, confidence}` validated against a schema. AC3: Result is a suggestion requiring confirmation. AC4: Timeout ≤ 5 s, then falls through to manual entry. AC5: Off by default (ADR-004). |
| FR-SCAN-05 | P0 | **Manual entry** fallback for the lot code with a large keyboard. Photo of the label is always kept. | AC: The entry is flagged `source=manual` and the photo is attached. |
| FR-SCAN-06 | P0 | Every confirmed scan stores a `scan_capture` (raw value, normalized value, symbology/source, confidence, optional photo, device time). | AC: Each line in an export can be traced back to its capture(s). |

## FR-TLC — Auto-TLC for unlabeled inbound product

| ID | P | Requirement | Acceptance criteria |
|---|---|---|---|
| FR-TLC-01 | P0 | When received product has **no lot code**, the worker taps "No lot code" and LotLine assigns a unique internal TLC. | AC1: Format `LL-{FACILITYCODE}-{YYMMDD}-{SEQ}` (Q-03). Unique per facility and generated **offline** without collisions (device prefix + local sequence). AC2: Marked `assigned_internally=true`. AC3: TLC source = this facility (to verify — regulatory doc §6). |
| FR-TLC-02 | P1 | Print the assigned TLC as a label (human-readable + GS1-128 or QR) on a paired Bluetooth thermal printer. | AC: Printed label scans back into the same TLC. |
| FR-TLC-03 | P0 | Without a printer, show the TLC in large text so it can be hand-written on the case. | AC: Shown in ≥ 32 sp with a copy count. |

## FR-RCV — Receiving CTE

| ID | P | Requirement | Acceptance criteria |
|---|---|---|---|
| FR-RCV-01 | P0 | Start a receive batch by choosing a supplier (recent and frequent first, search fallback). | AC: ≤ 2 taps for a top-5 supplier. |
| FR-RCV-02 | P0 | Attach a reference document: type (PO/BOL/Invoice/Other) + number, optionally from a photo with OCR suggestion. | AC1: Photo stored and linked. AC2: Missing doc number → batch can still finish and is flagged `missing_reference_doc`. |
| FR-RCV-03 | P0 | Per lot group: confirm quantity and unit (cases/lb/kg/each); product auto-matched (GTIN or alias) or picked. | AC1: Quantity > 0, with decimals allowed for weight units. AC2: Unknown product → `needs_review` and finish is still allowed. |
| FR-RCV-04 | P0 | Finish receiving: write a `RECEIVE` event per lot line with all KDEs, in a single local transaction, and queue it for sync. | AC1: Data survives an app kill right after the beep. AC2: Each event has `client_event_id` (UUIDv7), device time, user and device. AC3: The lot is added to the facility's lot pool (local + server) for auto-linkage. |

## FR-SHP — Shipping CTE

| ID | P | Requirement | Acceptance criteria |
|---|---|---|---|
| FR-SHP-01 | P0 | Start a ship batch: choose the customer + location and enter or scan the invoice #. | AC: Invoice # optional but flagged if missing. |
| FR-SHP-02 | P0 | Scan outgoing cases in batch mode (same engine as FR-SCAN-03). | — |
| FR-SHP-03 | P0 | **Auto-linkage**: match each outbound TLC (normalized) to the received lot in this facility and carry forward the product + TLC source. Works offline using the local lot cache. | AC1: Exact normalized match only — **no fuzzy match** (Law B-3). AC2: If several lots share the code (different suppliers), the worker picks (show supplier + receive date). |
| FR-SHP-04 | P0 | Unmatched outbound TLC is **recorded anyway** and flagged `unlinked_lot`. | AC: Never blocks dispatch. Appears in the review queue. |
| FR-SHP-05 | P0 | Confirm dispatch: write `SHIP` events per lot line and queue them. | Same durability AC as FR-RCV-04. |
| FR-SHP-06 | P1 | Warn (not block) when shipped quantity for a lot exceeds the received quantity. | AC: Soft warning + `qty_exceeds_received` flag. |

## FR-SYNC — Offline queue & sync

| ID | P | Requirement | Acceptance criteria |
|---|---|---|---|
| FR-SYNC-01 | P0 | Outbox: all events, captures and photo uploads queue locally and sync automatically when online (foreground and background). | AC1: Retries with exponential backoff. AC2: Push is idempotent (server dedups on `client_event_id`). AC3: Partial failure doesn't block other items. |
| FR-SYNC-02 | P0 | Pull reference data (partners, products, received lots for 90 days plus all open lots) to the device for offline use. | AC: Incremental via `updated_since` cursor. |
| FR-SYNC-03 | P0 | Visible sync status: pending count, last sync time, and an error state with a "send logs" action. | AC: Shows a red badge if anything has been unsynced for more than 24 h, and the owner sees this per device on the dashboard. |
| FR-SYNC-04 | P0 | Photos upload separately via presigned URLs. Events don't wait for photos. | AC: Event sync works with photo upload failing. |

## FR-DSH — Web dashboard (search, trace, review)

| ID | P | Requirement | Acceptance criteria |
|---|---|---|---|
| FR-DSH-01 | P0 | Event list with filters: TLC (exact/prefix), product, FTL category, date range, event type, supplier, customer, reference doc #, flags. | AC: p95 < 1.5 s on 2 years of data for a Growth-size facility (NFR-PERF-04). |
| FR-DSH-02 | P0 | Global search box (TLC, invoice #, PO #, product, partner). | — |
| FR-DSH-03 | P0 | **Lot trace view**: for a TLC, show upstream (receipts, supplier, TLC source, docs) and downstream (shipments, customers, quantities, invoices), with photos. | AC: Matches the export rows for the same filter exactly. |
| FR-DSH-04 | P0 | **Needs-review queue** with resolve-by-correction. | AC: Count badge; resolved items stay in history. |
| FR-DSH-05 | P1 | Device/worker activity panel (last sync per device, unsynced counts). | — |

## FR-EXP — 24-Hour FDA Export

| ID | P | Requirement | Acceptance criteria |
|---|---|---|---|
| FR-EXP-01 | P0 | Export the current filter (TLC(s), product(s), date range, partner) as an **FDA electronic sortable spreadsheet** in **XLSX and CSV**. | AC1: Columns exactly as `fda-export-spec.md`. AC2: One row per CTE event. AC3: No merged cells, formulas or hidden sheets; header row frozen; autofilter on. |
| FR-EXP-02 | P0 | Export reflects corrections: superseded events are excluded by default (optional "include history" sheet). | AC: Golden-file test covers corrections. |
| FR-EXP-03 | P0 | Export includes a cover sheet (XLSX) or companion README (CSV zip) with the facility, POC, generation time (UTC + local), filter used, row count and SHA-256 of the data. | — |
| FR-EXP-04 | P0 | Generation time < 60 s for 2 years of Growth-size data. Async job with progress for large exports. | NFR-PERF-03 |
| FR-EXP-05 | P0 | Every export is logged (user, time, filter, row count, file hash) and re-downloadable. | AC: Visible in an "Export history" list. |
| FR-EXP-06 | P1 | Email the export from the app to a recipient (e.g., an FDA investigator), with an audit-logged send. | AC: Recipient, time and file hash logged. |
| FR-EXP-07 | P0 | Warn before export if the result contains `needs_review` rows (don't block). | — |

## FR-COR — Corrections

| ID | P | Requirement | Acceptance criteria |
|---|---|---|---|
| FR-COR-01 | P0 | Owner/manager corrects an event by creating a superseding event with a reason. Originals are never modified. | AC1: DB rejects UPDATE/DELETE on `cte_events` (trigger test). AC2: History shows the chain. |
| FR-COR-02 | P1 | Dock worker can submit a correction request from mobile; the owner approves it. | — |

## FR-DOC — Reference documents & photos

| ID | P | Requirement | Acceptance criteria |
|---|---|---|---|
| FR-DOC-01 | P0 | Photos of BOL/PO/invoice and labels are stored privately and retained ≥ 24 months. | AC: Accessed only through presigned URLs (≤ 15 min TTL). |

## FR-PLAN — Traceability Plan generator

| ID | P | Requirement | Acceptance criteria |
|---|---|---|---|
| FR-PLAN-01 | P1 | Generate a draft written Traceability Plan PDF from facility data (procedures, FTL products handled, TLC assignment procedure, POC). | AC1: Clearly marked "Draft — owner must review". AC2: Template content reviewed by a compliance expert (Q-08). |

## FR-BIL — Plans & entitlements

| ID | P | Requirement | Acceptance criteria |
|---|---|---|---|
| FR-BIL-01 | P1 | Entitlements per facility (max workers/devices, monthly scan soft cap, features). | AC: Exceeding the scan cap **never** blocks scanning; it only notifies the owner. |

## Post-MVP (P2) — do not build yet
QuickBooks Online API sync · multi-facility & cross-facility transfers · mock-audit recall simulator · Transformation CTE · supplier portal / ASN import · Bluetooth handheld scanner SDKs · Spanish UI (structure must be ready now) · self-serve billing portal.
