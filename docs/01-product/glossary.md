# Glossary (use these exact terms in code, UI and docs — Law D-10)

| Term | Meaning | Code name |
|---|---|---|
| **FSMA** | FDA Food Safety Modernization Act (2011) | — |
| **FSMA 204 / Food Traceability Rule** | 21 CFR Part 1 Subpart S. The traceability record-keeping rule LotLine exists for | — |
| **FTL** | Food Traceability List: high-risk foods covered by the rule | `ftl_category` |
| **CTE** | Critical Tracking Event: a point in the supply chain where records are required. MVP: `RECEIVE`, `SHIP` | `cte_event`, `event_type` |
| **KDE** | Key Data Element: a required data field for a CTE (TLC, qty, dates, locations, …) | — |
| **TLC** | Traceability Lot Code: the batch/lot identifier on a case | `tlc_code` (`raw_value`, `normalized_value`) |
| **TLC Source** | The place where the TLC was assigned (e.g., the packer or farm) | `tlc_source_location_id` |
| **TLC Source Reference** | Alternative to the TLC source location: e.g., an FDA Food Facility Registration number or URL that leads to it | `tlc_source_reference` |
| **Location description** | Business name, phone and full address of a location | `partner_locations` |
| **Reference document** | Business document tied to the movement: PO, Bill of Lading (BOL), invoice, ASN | `reference_doc_type`, `reference_doc_number` |
| **BOL** | Bill of Lading: the carrier's shipping document | `BOL` |
| **PO** | Purchase Order | `PO` |
| **Batch (UI: "Shipment")** | One receive session (one supplier delivery) or ship session (one customer order) grouping many lot lines | `cte_batch` |
| **Lot line / event** | One TLC + quantity inside a batch = one CTE event row | `cte_event` |
| **Scan capture** | Raw output of a barcode/OCR/LLM read, before confirmation | `scan_capture` |
| **Auto-linkage** | Matching an outbound TLC to its inbound receive record to carry forward the TLC source | `lot linkage` |
| **Auto-TLC** | LotLine-assigned TLC for inbound product that arrived without one | `assigned_internally=true` |
| **Needs review** | A flag on a record with missing or doubtful data, for the owner to resolve on the dashboard | `needs_review` |
| **Correction** | A new event that supersedes an earlier one (never an edit) | `supersedes_event_id` |
| **24-Hour Export / FDA spreadsheet** | The electronic sortable spreadsheet (CSV/XLSX) produced on request | `export_job` |
| **Traceability Plan** | Written plan required by the rule; LotLine drafts it | `traceability_plan` |
| **GS1-128** | Barcode symbology commonly used on case labels with Application Identifiers (e.g., AI `(10)` = batch/lot, `(01)` = GTIN, `(13)` = pack date, `(17)` = expiry) | parser `gs1` |
| **GTIN** | Global Trade Item Number (product identifier in GS1 barcodes) | `gtin` |
| **OCR** | Optical Character Recognition: reading printed text from a label photo | `ocr` |
| **Facility** | One physical warehouse/site: the billing and tenancy unit | `facility` |
| **Organization** | The company that owns one or more facilities | `organization` |
| **Partner** | A supplier or customer business | `partner` (`type`: supplier/customer/both) |
| **ERP** | Enterprise Resource Planning software (NetSuite, SAP), which LotLine is *not* | — |
| **Offline queue / outbox** | Local list of unsynced events on the device | `outbox` |
| **Dock worker** | Warehouse staff who receive and ship | role `dock_worker` |
