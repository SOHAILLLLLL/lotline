# Out of Scope (hard boundary — Law A-3)

Do **not** build these in the MVP, even if they look easy or "natural". Point any request for them to this file and the roadmap.

| Excluded | Why |
|---|---|
| **Inventory management**: stock counts, on-hand quantities, reorder points, FIFO picking | LotLine is a compliance audit trail. Inventory invites comparison with ERPs, widens scope, and slows the dock |
| **Accounting, invoicing, payments, pricing** | Customers keep QuickBooks. "No workflow disruption" is a core promise |
| **Bin/aisle/real-time location tracking** inside the warehouse | Not required by FSMA 204 for Receive/Ship |
| **Transformation CTE** (repack, cut, mix, relabel, new TLC from inputs) | Complex parent-child lot logic. MVP targets Receive → Hold → Ship only. Roadmap P2 (Q-04) |
| **Harvesting / cooling / initial packing / first land-based receiving CTEs** | Upstream actors, not our ICP |
| **Legal determination of exemptions** | Legal advice risk. LotLine records; it doesn't adjudicate |
| **Full QuickBooks API sync** | P2. MVP uses CSV import |
| **Multi-facility / cross-facility transfers** | Multi-Site tier, post-MVP. Schema stays org → facility ready |
| **Recall simulator, analytics dashboards, supplier scorecards** | Post-MVP |
| **Supplier / customer portals, EDI/ASN ingestion** | Post-MVP |
| **Dedicated hardware scanner SDK integrations** | Post-MVP. Keyboard-wedge Bluetooth scanners may work for free and are not officially supported |
| **Native tablet / desktop scanning apps** | Phone app + web dashboard only |
| **Self-serve billing portal** | Manual/Stripe links in pilot |
| **Fuzzy auto-correction of lot codes** | Forbidden by Law B-3, now and later |
