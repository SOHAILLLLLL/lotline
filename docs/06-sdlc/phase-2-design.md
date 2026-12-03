# Phase 2 — Design (UX + Architecture)

**Goal:** a validated dock UX and an implementation-ready technical design.
**Skills:** `engineering:system-design`, `engineering:architecture`, `engineering:testing-strategy`, `design:design-system`, `design:design-critique`, `design:accessibility-review`, `design:design-handoff`.

## UX design activities
1. ⬜ Wireframes for the mobile screens: Login/PIN · Home (RECEIVE/SHIP) · Partner picker · Reference doc capture · Scan (batch) · Lot group confirm · Finish summary · Sync status · No-lot-code / Auto-TLC · Manual entry.
2. ⬜ Wireframes for the web: Setup wizard · Import · Events table + filters · Lot trace · Review queue · Export dialog + history · Users/devices.
3. ⬜ Design system: glove-size tokens (targets ≥ 56 dp; primary ≥ 64 dp), high-contrast palette, type scale (≥ 18 sp body), sound and haptic vocabulary (success / duplicate / review).
4. ⬜ Clickable prototype → **dock usability test with ≥ 5 workers, wearing gloves, in a cooler** (NFR-UX-05).
5. ⬜ Accessibility review of the designs; then handoff specs.

## Technical design activities
1. ✅ Tech stack, architecture, data model, API spec, export spec, ADR-001..005.
2. ⬜ ADR-006 tenancy enforcement (ORM manager + RLS); ADR-007 hosting (Q-12).
3. ⬜ Spikes (time-boxed, in `spikes/`, not production):
   - **S1:** VisionCamera + ML Kit on a low-end Android: GS1-128 decode and OCR speed on 50 real labels.
   - **S2:** SQLite outbox + kill-test durability.
   - **S3:** openpyxl streaming export of 500k rows in under 60 s.
4. ⬜ Test strategy finalized (`docs/07-quality/testing-strategy.md`) and shared test vectors defined (`tlc.json`, `gs1.json`).
5. ⬜ Threat model (STRIDE-lite) added to `security-and-privacy.md`.

## Exit gate
- [ ] Usability test: ≥ 4/5 workers complete receive and ship unaided in ≤ 90 s with gloves
- [ ] Spikes S1–S3 meet NFR-PERF-01 and -03 (or the requirements are revised)
- [ ] Architecture review: each P0 FR maps to components, API and data (no gaps)
- [ ] ADRs accepted; OpenAPI v1 draft committed
