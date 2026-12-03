# Problem Statement

## Primary problem

> Small US food wholesalers that handle foods on the FDA's Food Traceability List must keep lot-level chain-of-custody records and produce them as an **electronic sortable spreadsheet within 24 hours** of an FDA request. They have **no affordable tool** to capture this at the dock. Their current systems (paper, QuickBooks) track dollars and item names, not lot codes. In an audit or outbreak they cannot comply, and that exposes them to penalties, broad recalls and loss of major buyers.

## Problem breakdown

| # | Problem | Who feels it | Today's workaround | Consequence | LotLine answer |
|---|---------|--------------|--------------------|-------------|----------------|
| P1 | **No lot-level data.** QuickBooks records "10 cases Romaine", not "Lot A882 from Farm X". | Owner | Paper receiving logs, photos on personal phones, memory | Cannot answer "who got Lot X?" | Scan the TLC at receive and ship (FR-SCAN, FR-RCV, FR-SHP) |
| P2 | **The 24-hour deadline is infeasible on paper.** Building a sortable spreadsheet from invoices takes days. | Owner | Manual Excel at panic speed | Non-compliance, FDA escalation | One-click export (FR-EXP) |
| P3 | **ERPs are priced out of reach.** FSMA 204 modules and enterprise platforms run $12k–$100k+/yr plus setup. Margins are 3–5 %. | Owner (buyer) | Do nothing and hope | Exposure to risk | Flat ~$79–$449/mo per facility (see business doc) |
| P4 | **New software disrupts operations.** Migrating accounting or inventory takes months and breaks billing. | Owner, office staff | Avoid new tools | Adoption failure | No migration; works on top of QuickBooks |
| P5 | **Harsh dock conditions.** Gloves, cold, wet, noise, time pressure (perishables), dead Wi-Fi zones in coolers. | Dock workers | Clipboards (or skip records) | Missing or illegible data | Offline-first, glove-friendly, scan-not-type (NFR-UX, NFR-OFF) |
| P6 | **Recalls are too broad.** Without lot records you recall *everything* shipped that week. | Owner | Mass recall | Can bankrupt the business | Pinpoint which customers got which lot (FR-DSH-03 trace) |
| P7 | **Buyers enforce traceability now.** Retail chains and large distributors require supplier traceability regardless of the FDA's date. | Owner (sales) | Lose or don't win accounts | Revenue loss | Records on demand; shareable export |
| P8 | **Unlabeled inbound product.** Small exempt farms deliver without a TLC. | Dock worker, owner | Nothing | Gap in the chain | Auto-TLC assign + label print (FR-TLC) |
| P9 | **High crew turnover and shared logins.** | Owner | One shared login | Broken audit trail (who scanned?) | Per-facility pricing, unlimited workers, PIN login (FR-ADM-03) |
| P10 | **The mandatory written Traceability Plan.** The rule requires one; small firms don't know how to write it. | Owner | None | Non-compliance | Plan generator (FR-PLAN, P1) |

## Why now
- FSMA 204 is final and the compliance date is set. The pitch states the FDA moved it to **July 20, 2028** (verify; see Q-01).
- **Buyer mandates** already apply commercial pressure today, so the urgency doesn't wait for federal enforcement.
- Phones with on-device ML (barcode plus OCR) are now cheap and good enough to replace dedicated scanners.

## Problem validation status
These problems come from the pitch brainstorm and **have not yet been validated with real wholesalers**. Validation tasks are in `docs/06-sdlc/phase-0-planning.md` (customer discovery interviews) and `docs/08-risks/risks-assumptions-open-questions.md`.
