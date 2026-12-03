# Users — Personas, Conditions & Situations

> Personas are composites built from the pitch. Items marked *(assumption)* need validation in discovery interviews (Phase 0).

## Customer vs. user
- **Customer (payer):** the wholesale business, usually decided and paid for by the **owner/operator**.
- **Users:** the **owner** (setup, dashboard, audits) and the **dock crew** (scanning). Secondary: office manager/bookkeeper.
- **Recipients/stakeholders (non-users):** FDA investigators, downstream buyers (retail chains, restaurants), upstream suppliers.

---

## P1 — The Owner/Operator ("Rosa", primary buyer and admin)

| Attribute | Detail |
|---|---|
| Company | Regional produce / seafood / deli-cheese wholesaler, 5–50 staff, 1 warehouse (sometimes 2–5) |
| Role | Owns the business; does purchasing, sales and "compliance" on top of everything else |
| Tech | QuickBooks (Desktop or Online), Excel, email, smartphone. **No ERP.** Not technical |
| Device | Office desktop/laptop (dashboard); phone |
| Margins | Thin: 3–5 % |
| Fears | The FDA calling; a big buyer demanding traceability proof; an outbreak forcing a full-week recall that bankrupts the company |
| Current behaviour | Paper receiving logs, invoices in filing cabinets, tribal knowledge ("ask Juan which farm that was") |
| Goals | Stay legal and keep big accounts **without** an ERP project or a new hire |
| Frustrations | Enterprise software is expensive, slow to set up and breaks billing. Staff turnover undoes any training |
| Success looks like | "When the FDA called I sent the file in 5 minutes." |
| Design implications | 15-minute self-serve setup; CSV import from QuickBooks; one obvious **Export** button; plain language, no regulatory jargon without explanation; per-facility pricing |

## P2 — The Dock Worker / Receiver ("Luis", primary daily user)

| Attribute | Detail |
|---|---|
| Role | Unloads trucks, checks deliveries, loads delivery vans |
| Environment | **Walk-in coolers (~34 °F / 1 °C), freezers, wet floors, condensation, noise, forklifts**, early-morning shifts |
| Hands | **Gloves** (often insulated or wet); frequently holding a box or a pallet jack in the other hand |
| Time pressure | Perishables must reach cold storage fast; trucks are waiting; restaurant deliveries run on fixed windows |
| Connectivity | **Dead zones** inside coolers and steel buildings; spotty Wi-Fi on the dock |
| Device | Company phone shared between shifts, or a personal Android phone *(assumption)*; possibly a cheap Bluetooth/handheld scanner |
| Tech comfort | Uses WhatsApp/social apps; low tolerance for forms |
| Language | Many dock crews are bilingual or Spanish-first *(assumption — Q-07)* |
| Tenure | **High turnover.** New hires must learn the app in under 5 minutes |
| Motivation | Finish the truck, don't get blamed. Compliance is not their goal |
| Frustrations | Typing on a phone with gloves; apps that freeze offline; popups; tiny buttons |
| Design implications | Scan-not-type; ≥ 56 dp targets; beep + vibrate + colour feedback; batch mode with no taps between cases; offline-first; PIN login; icons + short words; Spanish-ready; tolerant of bad labels (OCR fallback, manual entry as last resort) |

## P3 — Office Manager / Bookkeeper ("Dana", secondary) *(assumption)*

| Attribute | Detail |
|---|---|
| Role | Handles QuickBooks, invoices, vendor/customer lists |
| Uses LotLine for | Importing partner and product CSVs, resolving `needs_review` items, attaching reference documents, running exports when the owner is away |
| Design implications | `manager` role; review queue; bulk CSV import with clear error reports |

## P4 — FDA Investigator (external recipient, non-user)

| Attribute | Detail |
|---|---|
| Situation | Investigating an outbreak (E. coli, Listeria, Salmonella) or doing a routine records check |
| Needs | An **electronic sortable spreadsheet** with the required KDEs for the requested lots, products or date range, **within 24 hours** |
| Design implications | The export follows FDA's template; values are unambiguous (full location descriptions, ISO dates, units spelled out); one row per CTE event; filterable and sortable; no merged cells or formulas |

## P5 — Downstream Buyer (retail chain, large distributor, restaurant group)

| Attribute | Detail |
|---|---|
| Situation | Enforces its own **supplier traceability mandates** now, ahead of federal enforcement |
| Needs | Proof the wholesaler can trace lots; sometimes the same spreadsheet for its own recall work |
| Design implications | The export can be filtered **by customer**; professional-looking output |

## P6 — Upstream Supplier (farm, packer, processor, fishing vessel / importer)

| Attribute | Detail |
|---|---|
| Situation | Labels vary: GS1-128 barcodes, QR codes, plain printed text, handwritten or **no lot code at all** (exempt small farms) |
| Design implications | Multi-format capture (GS1, QR, OCR, LLM fallback, manual); **Auto-TLC** for unlabeled product; TLC source can default to the supplier and be refined |

## P7 — LotLine Onboarding/Support (internal)

| Attribute | Detail |
|---|---|
| Role | White-glove onboarding ($299): imports QuickBooks CSVs, drafts the Traceability Plan, trains the crew |
| Design implications | Admin tools (Django admin), impersonation with audit log, import tools |

---

## Situations matrix (the conditions every dock feature must survive)

| Condition | Frequency | Requirement that answers it |
|---|---|---|
| No network in the cooler | Daily | NFR-OFF-01..04 |
| Gloves on | Always | NFR-UX-01, Law C-3 |
| Wet, smudged or torn label | Weekly | FR-SCAN-04 (LLM fallback), FR-SCAN-05 (manual) |
| No lot code on box (exempt farm) | Weekly for produce | FR-TLC-01..03 |
| 20+ cases on a pallet | Every truck | FR-SCAN-03 batch mode |
| Mixed-lot pallet | Common | Batch mode groups by TLC with counts |
| New worker on first day | Monthly (turnover) | NFR-UX-05 (≤ 5 min to learn) |
| Phone dies or app killed mid-batch | Occasional | NFR-OFF-03 (draft persisted) |
| Shared phone between shifts | Common | FR-ADM-03 quick PIN switch |
| Outbound case whose lot was never received in LotLine | Early adoption weeks | Law B-9, FR-SHP-04 (record + flag) |
| FDA calls Friday 4 pm | Rare, critical | FR-EXP-01..05, NFR-PERF-03 |
