# Phase 4 — Testing & Quality Assurance

**Goal:** prove the MVP is correct, durable, secure and usable on a real dock before customers rely on it.
**Skills:** `engineering:testing-strategy`, `security-review`, `code-review`, `design:accessibility-review`, `design:research-synthesis`, `engineering:debug`.

## Test campaigns
| Campaign | What | Pass criteria |
|---|---|---|
| Automated suite | Unit, integration, contract, E2E, golden export | 100 % green; coverage gates met (Law E-3) |
| **Sync chaos** | Airplane mode toggling, interrupted pushes, duplicate pushes, app kill mid-batch, clock skew, 5,000-event backlog | **0 lost and 0 duplicated events** (NFR-REL-01, NFR-OFF-04) |
| Performance | Scan latency on reference devices; 500k-row export; dashboard queries | NFR-PERF-01..04 |
| **Label recognition** | Evaluation set of ≥ 200 real labels: barcode, on-device OCR, LLM fallback | Exact lot match ≥ 98 % barcodes; OCR suggestion correct ≥ 85 % *(target; tune after Phase 0 data)*; zero unconfirmed records |
| **Mock FDA audit** | Seed a realistic month; pick 5 random lots and 1 date-range request; a non-engineer produces the spreadsheet | 100 % correct rows vs. hand-built expected; each < 60 s |
| Security | `security-review`, dependency audit, tenant-isolation tests, auth brute-force tests, presigned URL expiry | No high or critical findings open |
| Accessibility | Mobile and web review; glove test; cold test (phone at ~34 °F for 30 min) | WCAG AA; NFR-UX met |
| Field pilot UAT | 2+ design partners use it on real trucks for 2 weeks alongside paper | ≥ 95 % of shipped cases linked; worker SUS ≥ 70; no blocking bugs |

## Bug policy
- Severity S1 (data loss, wrong export, cross-tenant leak): stop the release and fix immediately, with a regression test (Law E-6).
- S2 (dock flow broken, no workaround): fix before release.
- S3/S4: triage into the backlog.

## Exit gate
- [ ] All campaigns pass
- [ ] Traceability matrix: every P0 FR has ≥ 1 passing test
- [ ] Security review signed; no open S1/S2
