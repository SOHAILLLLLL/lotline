# User Flows (MVP)

Time budgets are **targets** (see NFR-PERF). Requirement IDs are in brackets.

---

## Flow 1 — One-time setup (≈15 min, Owner, web dashboard)

1. **Sign up**: email + password → create Organization + first Facility. [FR-ADM-01]
2. **Facility profile**: legal name, address, phone, timezone, **FDA traceability point of contact** (name, phone, email). [FR-ADM-01]
3. **Import partners & products** [FR-ADM-02]
   - Upload a QuickBooks vendor/customer CSV export (or type them in). Target: top ~20 suppliers, ~50 customers.
   - Map columns → preview → fix errors → import. Each partner needs a full **location description** (name, phone, address).
   - Add core products and tag each with an **FTL category** (e.g., Atlantic Salmon → Finfish; Romaine → Leafy greens; Brie → Soft cheese). Optional: GTIN and default unit.
4. **Add crew**: name + phone → LotLine generates a 4–6 digit PIN (or the worker sets one) → SMS or printed invite with the app download link. [FR-ADM-03]
5. *(P1)* **Generate Traceability Plan** draft → owner reviews → downloads PDF. [FR-PLAN-01]

Exit state: facility ready; workers can log in on phones.

---

## Flow 2 — Receiving at the dock (≈60 s, Dock worker, mobile, may be offline)

1. Open app → (PIN if session expired) → home shows two giant buttons: **RECEIVE** / **SHIP**. [FR-RCV-01]
2. Tap **RECEIVE** → pick **Supplier** from the recent/frequent list (search as fallback). [FR-RCV-01]
3. **Reference document**: snap a photo of the PO/BOL. OCR suggests the doc number, and the worker confirms or types it. Can be skipped, and the batch gets flagged. [FR-RCV-02, FR-DOC-01]
4. **Scan cases** (batch mode): point the camera at labels and scan continuously. [FR-SCAN-01..03]
   - Each read → beep + vibrate + green flash → the lot appears in a grouped list: `Romaine 24ct · Lot A882 · ×12`.
   - Unreadable label → hold to capture a photo → on-device OCR → (if allowed and online) LLM fallback → else manual entry. [FR-SCAN-04, -05]
   - No lot code on the box → **"No lot code"** → Auto-TLC assigned (and label printed if a printer is paired). [FR-TLC-01..03]
5. **Confirm quantities**: for each lot group, the count is pre-filled from the scans. Adjust with +/- and set the unit (cases by default). [FR-RCV-03]
6. Tap **FINISH RECEIVING** → summary (lots, counts, flags) → confirm. Events are written locally with timestamps and queued for sync. [FR-RCV-04, NFR-OFF]
7. Back to home; the sync indicator shows pending → synced.

Errors / edge: duplicate scan of the same case barcode → "already counted" tone (counts only if the worker taps +). Product not recognized → `needs_review`, pick product later. App killed → draft restored on reopen.

---

## Flow 3 — Shipping to customers (≈45 s, Dock worker, mobile, may be offline)

1. Tap **SHIP** → pick **Customer** (e.g., Mario's Trattoria) → enter or scan the **Invoice #** (QuickBooks invoice). [FR-SHP-01]
2. **Scan outgoing cases** as they are loaded. [FR-SHP-02]
3. **Auto-linkage**: each TLC is matched to the facility's received lots (locally cached) → the TLC source and product carry forward automatically. [FR-SHP-03]
   - No match (lot never received in LotLine) → recorded anyway with a ⚠ flag `unlinked_lot` for owner review. [FR-SHP-04]
4. Confirm counts → tap **CONFIRM DISPATCH** → events stored and queued. [FR-SHP-05]

---

## Flow 4 — FDA request / recall (≈30 s to file, Owner, web dashboard)

1. **Trigger**: FDA asks for "all records for Lot L9921" or "all leafy greens shipped Oct 1–15".
2. Owner logs in → **Search** bar: TLC, product, FTL category, date range, supplier, customer. [FR-DSH-01, -02]
3. **Trace view** for a lot: upstream (supplier, TLC source, receive date, PO/BOL) → downstream (every customer, qty, ship date, invoice). [FR-DSH-03]
4. Review banner: "3 records in this result need review" → resolve or acknowledge. [FR-DSH-04]
5. **Export FDA 24-Hour Spreadsheet** → choose XLSX/CSV → file generated (< 60 s) → download, or email it to the investigator from the app with an audit-logged send. [FR-EXP-01..05]
6. The export is logged (who, when, filter, file hash) for the facility's own records. [FR-EXP-05]

---

## Flow 5 — Owner review queue (daily/weekly, Owner/Manager)
1. Dashboard → **Needs review** tab: unlinked lots, missing reference docs, unknown products, low-confidence OCR, clock-skew events. [FR-DSH-04]
2. Resolve each by creating a **correction event** (never an edit) with a reason. [FR-COR-01]

---

## Flow 6 — Corrections on mobile (rare)
- Within an open batch: remove or adjust a line freely (not yet committed).
- After finish: "Report a mistake" → creates a correction request event → the owner approves it on the dashboard. [FR-COR-02]
