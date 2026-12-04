# Risks, Assumptions & Open Questions

> **Important:** the source pitch is an AI (Gemini) brainstorm. Regulatory statements, prices, competitor costs and market sizes in it are **unverified**. Treat them as hypotheses until checked.

## Open questions

| ID | Question | Why it matters | Blocks | Owner | Status |
|---|---|---|---|---|---|
| **Q-01** | What is the current FSMA 204 compliance date? (Pitch: extended to July 20, 2028) | Messaging, urgency, roadmap timing | Marketing copy | Founder | Open |
| **Q-02 BLOCKER** | What are the exact columns and format of FDA's official sortable spreadsheet template? | Export correctness is the core promise | M5, FR-EXP-01 | Founder + compliance advisor | Open |
| Q-03 | Auto-TLC format: is `LL-{FAC}-{YYMMDD}-{SEQ}` acceptable? Is there any requirement on TLC structure? Must the TLC source be the facility? | FR-TLC-01 | M2 | Compliance advisor | Open |
| **Q-04** | What % of ICP wholesalers repack, cut or relabel (Transformation CTE)? | If high, the MVP's scope may not fit the ICP | Scope | Phase 0 interviews | Open |
| Q-05 | Do seafood customers act as "first land-based receivers"? | Additional CTE/KDEs | Seafood segment | Phase 0 | Open |
| Q-06 | Device mix (Android vs iOS, min OS versions, existing handheld scanners)? | NFR-COMP-01, test matrix | M0 | Phase 0 | Open |
| Q-07 | Is a Spanish UI required at launch? | NFR-I18N, adoption | M2 UX | Phase 0 | Open |
| Q-08 | Who reviews the Traceability Plan template content? | Legal risk | FR-PLAN-01 | Founder | Open |
| Q-09 | Verify competitor pricing (ERP modules $12k–$100k+/yr; light tools $49–$99/mo) and identify named competitors | Positioning, pricing | GTM | Founder | Open |
| Q-10 | Willingness to pay at $79 / $199 / $449 | Business viability | Pricing | Phase 0 | Open |
| Q-11 | After cancellation, how long do we keep data read-only, and at what cost? | Retention vs billing | FR-BIL, NFR-RET | Founder | Open |
| Q-12 | Hosting choice (GCP Cloud Run + Cloud SQL vs AWS vs Render/Fly + Supabase) | ADR-007 | M0 | Tech lead | Open |
| Q-13 | Lot cache window on devices (90 days enough? lots held longer, e.g., frozen seafood, hard to predict) | Offline linkage accuracy | M3 | Tech lead + Phase 0 | Open |
| Q-14 | Encrypt the device SQLite (SQLCipher) or rely on OS encryption? | Lost-device risk vs complexity | M2 | Tech lead | Open |
| Q-15 | LLM provider for fallback OCR; DPA, no-training terms, cost per call | ADR-004 | FR-SCAN-04 | Tech lead | Open |
| Q-16 | Privacy-law obligations (CCPA, state laws) for worker PII | ADR-005 | — | Founder | Open |
| Q-18 | Move the dashboard session to an httpOnly cookie (backend-for-frontend) before general availability? Needs CSRF protection and API + dashboard on one site | Limits damage from any XSS bug (ADR-008) | GA hardening | Tech lead | Open |
| Q-17 | Should a dock worker be able to **sign in with no signal** (offline PIN check against a hash cached on the device)? M0 needs signal to sign in; a signed-in session survives offline. Offline PIN checks weaken the lockout (it can't be enforced across devices) | Shift change inside a cooler | M2 dock UX | Founder + tech lead | Open |

## Assumptions (to validate)
| ID | Assumption | Validation |
|---|---|---|
| A-01 | Wholesalers handle mostly Receive → Hold → Ship without transformation | Interviews (Q-04) |
| A-02 | Most cases carry a printed or barcoded lot code; a minority has none | Label photo set |
| A-03 | Dock crews have or can be given smartphones | Interviews |
| A-04 | Owners can export vendor/customer lists from QuickBooks as CSV | Sample files from pilots |
| A-05 | Buyer mandates create urgency before the federal compliance date | Interviews |
| A-06 | Workers will tolerate ~60 s per receipt | Usability test |
| A-07 | Per-facility pricing is acceptable to owners | Pilot sales |

## Risks
| ID | Risk | L | I | Mitigation |
|---|---|---|---|---|
| R-01 | **Wrong regulatory interpretation** → non-compliant export | M | **H** | Q-02 blocker; compliance advisor review; CFR citations; terms of service disclaimers |
| R-02 | OCR/barcode accuracy on real labels too low → slow dock, bad data | M | H | Label dataset early (Phase 0); human confirmation; LLM fallback; manual entry |
| R-03 | Offline sync bugs → lost or duplicated records | M | **H** | ADR-003 simplicity; chaos tests; idempotency; device health alerts |
| R-04 | Worker adoption fails (skipped scans) | M | H | Glove-first UX; ≤ 60 s flows; owner dashboard of coverage (% shipped cases linked) |
| R-05 | Compliance date slips again → reduced urgency | M | M | Buyer-mandate positioning; recall-survival value |
| R-06 | Competitors (light tools, ERP vendors' SMB tiers) undercut us | M | M | Win on dock UX + offline + one-click export; tight ICP |
| R-07 | Scope creep into inventory/ERP | H | M | out-of-scope.md; Law A-3 |
| R-08 | Transformation needed by most ICPs (Q-04) | M | H | Validate in Phase 0; design the data model to allow parent-child lots later |
| R-09 | LLM costs or vendor terms | L | M | Fallback-only, opt-in, budgets, abstraction |
| R-10 | Security incident / cross-tenant leak | L | **H** | RLS + tests + security reviews |
