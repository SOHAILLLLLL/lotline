# Business Model & Pricing

> Figures come from the pitch and are **hypotheses** to validate in pilot (Q-09, Q-10).

## 1. Model
**B2B vertical SaaS**, product-led + inside-sales hybrid.

| Stream | Type | Detail |
|---|---|---|
| Subscription | Recurring (primary) | Priced **per facility**, not per seat. Monthly or annual (annual discount) |
| White-glove onboarding | One-time, **$299** | Import QuickBooks customer/vendor CSVs, configure products/FTL categories, draft the written Traceability Plan PDF, crew training |
| Label kits | Hardware resale (30–40 % markup) | Pre-configured thermal label printers + weatherproof label rolls for printing internal TLCs on unlabeled produce |

## 2. Why per-facility pricing (decision — see ADR-001)
Dock crews turn over constantly. If you charge per seat, owners share one login across five phones, which **breaks the audit trail** (you can't tell who scanned). A flat price per warehouse encourages 100 % of the crew to be on the app. The product must therefore allow **unlimited worker accounts** on Growth and above.

## 3. Tiers (billed annually)

| Tier | Price | Target | Limits & features |
|---|---|---|---|
| **Starter** | **$79/mo** | Micro-wholesalers, small brokers, single cold-storage rooms | 1 facility · up to 3 dock scanner devices/users · up to **1,000 lot scans/month** · 24-Hour FDA export · 2-year retention |
| **Growth (Core)** | **$199/mo** | Regional produce, seafood and deli distributors (10–40 staff) | 1 facility · **unlimited** dock workers · unlimited OCR + barcode scans · QuickBooks customer/vendor sync · Auto-TLC label printing · FDA Traceability Plan generator |
| **Multi-Site** | **$449/mo** | Distributors with 2–5 regional warehouses or cross-docks | Up to 3 facilities (+$129 per extra site) · cross-facility lot transfers · mock-audit recall simulator · priority phone support |

**Price anchors:** part-time compliance clerk ~$2,500/mo; ERP $1,500+/mo; light-tier tools $49–$99/mo.

### Engineering implications of pricing (must be enforceable in code)
| Rule | Requirement |
|---|---|
| Plan entitlements are data, not hard-coded `if` statements | FR-BIL-01 entitlement service |
| Starter scan cap (1,000/mo) must **never block a dock scan** (Law B-9/C-1) | Soft cap: warn the owner, allow overage, notify for upgrade |
| Starter device/user cap of 3 | Enforced at worker invite, not at scan time |
| Retention is never tied to payment status | Records must stay exportable for 24 months even after cancellation (read-only export mode) — **Q-11** |

## 4. Why small wholesalers will pay (painkiller, not vitamin)
1. **Customer gatekeeping.** Retail chains, supermarket groups and large distributors enforce supplier traceability now. No electronic lot traceability means they get dropped as a vendor.
2. **ERP price wall.** $12k–$100k+/yr plus setup is impossible at 3–5 % margins. LotLine is about 1/50th of that.
3. **Zero workflow disruption.** It is not an inventory system, so nothing needs migrating. QuickBooks keeps the money; LotLine lives on the dock.
4. **Recall survival.** Batch-level records let them recall 4 cases from 1 lot sent to 2 restaurants, instead of everything shipped that week.

## 5. Unit economics (to model in pilot)
- Target gross margin above 80 % (cloud + SMS + optional LLM OCR costs per facility must stay below about $10/mo at Growth usage). This is a **constraint on the LLM fallback**: it is used only on on-device failure (ADR-004).
- CAC is kept low through associations and consultants; payback under 6 months.
- Churn risk: if the regulatory date slips, perceived urgency drops. Mitigate with buyer-mandate messaging and recall-simulator value.

## 6. MVP billing scope
MVP pilot: **manual invoicing / Stripe Checkout links**. In-app plan enforcement covers only the entitlement flags needed for limits (FR-BIL-01). A full self-serve billing portal is post-MVP.
