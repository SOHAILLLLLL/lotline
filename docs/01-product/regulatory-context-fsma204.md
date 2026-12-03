# Regulatory Context — FDA FSMA Section 204 (Food Traceability Rule)

> ⚠️ **Authority notice for agents.** This document summarizes the rule for product design. The legally binding text is **21 CFR Part 1, Subpart S (§§ 1.1300–1.1465)** plus FDA guidance and FAQs. The pitch transcript is AI-generated and is **not** authoritative. Before any requirement that encodes regulatory meaning (KDE lists, export columns, exemptions, retention) is released, a human must verify it against the CFR text. Items needing verification are tagged **[VERIFY]** and tracked in `docs/08-risks/risks-assumptions-open-questions.md`.

## 1. What the rule is
The Food Traceability Rule implements Section 204(d) of the FDA Food Safety Modernization Act (FSMA). Anyone who **manufactures, processes, packs or holds** foods on the **Food Traceability List (FTL)** must keep **Key Data Elements (KDEs)** linked to **Traceability Lot Codes (TLCs)** for specific **Critical Tracking Events (CTEs)**, and must provide them to the FDA on request.

## 2. Compliance date
- Originally January 20, 2026. The pitch states it was extended to **July 20, 2028**. **[VERIFY — Q-01]**
- **Commercial reality:** large retailers and distributors already require supplier traceability, so customers need LotLine before the federal date.

## 3. Foods covered (Food Traceability List — summary)
Only FTL foods require records. Our target segments and their typical FTL items:

| Segment | FTL examples (from pitch) | Not covered (examples) |
|---|---|---|
| Fresh produce | Leafy greens (incl. fresh-cut), tomatoes, cucumbers, melons, peppers, fresh herbs, tropical tree fruits (e.g., mango), sprouts, fresh-cut fruits and vegetables | Most whole produce not on the list (e.g., apples, potatoes) **[VERIFY per item]** |
| Seafood | Finfish fresh/frozen (salmon, tuna, snapper), smoked finfish, crustaceans (shrimp, crab, lobster), molluscan bivalve shellfish (oysters, clams, mussels) | — |
| Deli & dairy | Soft and semi-soft cheeses (brie, mozzarella, feta, queso fresco), shell eggs, nut butters, refrigerated ready-to-eat deli salads (potato salad, coleslaw) | Hard cheeses (e.g., cheddar) |

**Product implication:** each `product` has an `ftl_category`. Non-FTL products may be recorded, but they are labelled as such and excluded from exports by default (FR-ADM-02).

## 4. Critical Tracking Events (CTEs)

| CTE | Who | In LotLine MVP? |
|---|---|---|
| Harvesting / Cooling / Initial Packing | Farms, packers | ❌ (upstream of our customers) |
| First land-based receiving (seafood from a vessel) | First receivers | ❌ (possible later; see Q-05) |
| **Receiving** | Wholesalers | ✅ **Core** |
| **Shipping** | Wholesalers | ✅ **Core** |
| Transformation (repack, cut, mix, relabel) | Processors, some wholesalers | ❌ MVP; roadmap item. Note that **re-packing or cutting creates a new TLC** **[VERIFY]**, so customers who repack cases need this (Q-04) |

## 5. Key Data Elements we capture

> Field names below map to `docs/05-architecture/data-model.md` and to the export columns in `fda-export-spec.md`. **[VERIFY each list against §1.1345 (receiving) and §1.1340 (shipping)]**

### 5.1 Receiving CTE KDEs
| KDE | LotLine field | Source at the dock |
|---|---|---|
| Traceability Lot Code (TLC) | `traceability_lots.tlc_code` | Scan / OCR / auto-assigned |
| Quantity and unit of measure | `cte_events.quantity`, `unit_of_measure` | Worker confirms (stepper) |
| Product description | `products.name` (+ description) | Matched from scan or picked from list |
| Location description of the immediate previous source (shipper) | `cte_batches.partner_location_id` (supplier) | Selected supplier |
| Location description of where the food was received | `facilities` (receiving location) | Implicit (the facility) |
| Date received | `cte_events.event_timestamp` | Auto |
| Location description of the TLC source, or TLC source reference | `traceability_lots.tlc_source_location_id` / `tlc_source_reference` | Label, the supplier by default, or owner review |
| Reference document type and number (PO, BOL, invoice) | `cte_batches.reference_doc_type`, `reference_doc_number` | Photo + typed/OCR number |

### 5.2 Shipping CTE KDEs
| KDE | LotLine field |
|---|---|
| TLC | linked `traceability_lots` |
| Quantity and unit of measure | `cte_events.quantity`, `unit_of_measure` |
| Product description | `products.name` |
| Location description of the immediate subsequent recipient (ship-to) | `cte_batches.partner_location_id` (customer) |
| Location description of where the food was shipped from | facility |
| Date shipped | `cte_events.event_timestamp` |
| Location description of the TLC source, or TLC source reference | carried forward from the receive record (**auto-linkage**) |
| Reference document type and number | invoice # / BOL |

**"Location description"** = business name, phone number and physical address (street, city, state, ZIP) **[VERIFY]**. Partners must therefore store all of these.

## 6. TLC assignment rules (important for FR-TLC)
- A wholesaler that only **receives and ships** generally **keeps the TLC assigned upstream**. It must not invent a new one.
- If food arrives from a person **not subject to the rule** (e.g., an exempt small farm) with **no TLC**, the receiver must **assign a TLC** **[VERIFY §1.1345(b)]**. That is the case LotLine's "Auto-TLC Generator" covers.
- Assigning a new TLC during transformation is out of MVP scope.

## 7. Providing records to the FDA
- On request, provide records **within 24 hours** (or a reasonable time the FDA agrees to).
- When the request relates to an outbreak, recall or public-health threat, provide an **electronic sortable spreadsheet** with the relevant KDEs for the products, date ranges or TLCs requested **[VERIFY exact trigger conditions]**.
- FDA has published a **sortable spreadsheet template**. Our export columns **must be reconciled with it** (BLOCKER Q-02).

## 8. Record retention
- Keep records for **2 years** from creation, as original paper, electronic records or true copies. LotLine policy: **retain ≥ 24 months plus a 90-day buffer; never auto-delete** (NFR-RET-01).

## 9. Traceability Plan
- Covered entities must maintain a **written traceability plan**: procedures for maintaining records, how FTL foods are identified, how TLCs are assigned, a point of contact, and (for farms) a farm map **[VERIFY]**. LotLine can generate a draft (FR-PLAN-01, P1). The owner remains responsible for its contents.

## 10. Exemptions (out of product logic for MVP)
Partial and full exemptions exist (e.g., small producers, certain retail food establishments, foods that receive a kill step). LotLine **does not** determine whether a customer is exempt. Onboarding states this clearly, and UI copy must not give legal advice (Law A-4).

## 11. Sources to cite (to be confirmed by a human)
- 21 CFR Part 1 Subpart S — Additional Traceability Records for Certain Foods
- FDA: "Food Traceability List" and "Food Traceability Rule" pages, FAQs, sortable spreadsheet template
- Secondary sources named in the pitch: Primority FSMA 204 guide; iFoodDS "FTL in Pictures"; "How to Pick Food Traceability Software: 2026 Buyer's Guide"
