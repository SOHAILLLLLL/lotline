# Product Vision — LotLine

## 1. The pitch

> **Scan lot codes at the dock, and LotLine builds the FDA's 24-hour sortable traceability spreadsheet for you.** Built for small produce, seafood and deli/cheese wholesalers who don't have an ERP.

## 2. What we are making (one paragraph)

LotLine is a **lightweight, mobile-first compliance tool**: a digital bridge between the physical boxes on a loading dock and a strict federal record-keeping rule (FDA FSMA Rule 204). Dock workers scan or photograph case labels when food **arrives** and when it **leaves**. LotLine pulls out the Traceability Lot Code (TLC), product, quantity and partner, and quietly logs a chain-of-custody record. If the FDA (or a big buyer) asks for records, the owner clicks **one button** and gets the exact sortable spreadsheet the FDA requires, well within 24 hours.

## 3. What LotLine is — and is not

| LotLine **IS** | LotLine **IS NOT** |
|---|---|
| A regulatory audit trail (chain-of-custody recorder) | An inventory management system (no stock counts or reorder points) |
| A lot-level tracker: "which restaurants got Lot #9921?" | A SKU-level tracker: "how many cases of shrimp do we have left?" |
| A layer **on top of** QuickBooks and paper invoices | A replacement for accounting, invoicing or an ERP |
| Used by dock workers (scanning) and owners (audits) | Used by purchasing or accounting teams |
| "Survival insurance": avoids fines, wider recalls and lost buyers | An efficiency "vitamin" |

**Mental model:** a *black-box flight recorder for food boxes*. Nobody looks at it day to day, but when something goes wrong it proves exactly what happened in 30 seconds.

## 4. Value proposition

| For | Who | LotLine gives | Unlike |
|---|---|---|---|
| Small–mid regional food wholesalers (5–50 staff) | must comply with FSMA 204 but run on QuickBooks, paper and tribal knowledge | FDA-ready lot traceability records from a phone scan, plus a one-click 24-hour spreadsheet | ERPs (NetSuite, SAP) or enterprise traceability platforms costing $12k–$100k+/yr plus setup, which disrupt billing and take months to train |

**Core promises (in priority order):**
1. **Compliant:** captures the required KDEs for Receive and Ship CTEs and produces the sortable spreadsheet.
2. **Never slows the dock:** about 60 s per receipt, about 45 s per shipment, works with gloves, in the cold and offline.
3. **No migration:** keep QuickBooks and current invoicing. Setup takes about 15 minutes.
4. **Affordable:** a flat price per facility, roughly 1/50th of the cost of an ERP.

## 5. Elaborated pitches

### 5.1 Investor pitch (market gap + urgency)
> Under FDA Rule 204, any wholesaler handling produce, seafood or deli items must be able to hand over an electronic, sortable traceability spreadsheet within 24 hours of an FDA request. Enterprise distributors spend six figures on ERPs to automate this, but thousands of small regional wholesalers still run on paper clipboards and QuickBooks, which leaves them exposed to shutdowns during a recall.
>
> LotLine solves this without disrupting their warehouse. Workers simply scan box labels with their phones at the receiving and shipping docks. LotLine captures the lot codes in the background and generates the FDA-compliant, 24-hour sortable spreadsheet with one click. We give small wholesalers enterprise-grade compliance for the price of a monthly software subscription.

### 5.2 Customer / sales pitch (pain relief + simplicity)
> If the FDA calls tomorrow asking for your lot traceability records, you have 24 hours to hand them a formatted, sortable spreadsheet: not a stack of paper invoices or a QuickBooks export. You shouldn't have to buy a $50,000 ERP or hire a full-time compliance clerk just to stay legal.
>
> With LotLine, your dock crew just scans incoming and outgoing lot codes with a smartphone. No complicated inventory setup, and no change to how you bill customers. We connect the dots behind the scenes, so if an audit or recall ever happens, your 24-hour FDA spreadsheet is ready in seconds.

## 6. Success metrics (MVP / pilot)

| Metric | Target |
|---|---|
| Time to produce the FDA spreadsheet for one lot or a date range | < 60 s (versus 1–3 days on paper) |
| Median receive flow time (one supplier, one pallet, ~20 cases) | ≤ 60 s |
| Median ship flow time (one invoice) | ≤ 45 s |
| Share of shipped cases linked to a known received lot | ≥ 95 % |
| Scans lost (confirmed locally but never reaching the server) | **0** |
| Owner setup time | ≤ 15 min (self-serve) |
| Pilot weekly active facilities still scanning in week 8 | ≥ 80 % |
| Mock-audit pass (complete, correct spreadsheet for a random lot) | 100 % |

## 7. Product principles

1. **Compliance correctness over features.** One correct export beats ten dashboards.
2. **The dock is sacred.** If a feature adds a tap on the dock, it must remove one somewhere else.
3. **Capture now, clean up later.** Never block a scan. Flag issues for owner review.
4. **Fit the current workflow.** Bolt onto QuickBooks and paper; never ask them to migrate.
5. **Boring, auditable technology.** Relational database, append-only events, deterministic exports.
