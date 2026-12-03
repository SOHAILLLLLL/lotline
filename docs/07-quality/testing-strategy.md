# Testing Strategy

## Principles
1. The riskiest code gets the most tests: **TLC normalization, GS1 parsing, lot linkage, sync idempotency, export row-building, tenancy, append-only enforcement.**
2. Test first for domain logic (Law E-1). Tests reference requirement IDs in their names or docstrings, e.g. `test_FR_SHP_03_exact_match_only`.
3. Deterministic tests only. No real network, fixed clocks (freezegun / fake timers), seeded randomness.

## Test pyramid

| Layer | Tooling | Scope | Gate |
|---|---|---|---|
| Unit — domain | pytest + hypothesis; Jest | Pure functions; property tests (e.g., `normalize(normalize(x)) == normalize(x)`; GS1 round-trips) | ≥ 90 % branch on domain |
| Shared vectors | JSON files in `packages/contracts/test-vectors/` run by **both** TS and Python | TLC normalization, GS1 parse, Auto-TLC format | Both implementations pass 100 % |
| Integration — API + DB | pytest-django with real Postgres (testcontainers / compose) | Endpoints, transactions, triggers, RLS, idempotency | All P0 endpoints |
| Contract | OpenAPI schema diff + generated client compile + schemathesis (fuzz) | API ↔ clients | No breaking diff without a version bump |
| Mobile component | React Native Testing Library | Screens, batch-mode state machine | Key screens |
| Mobile E2E | Maestro on emulators (Android + iOS) | Receive/ship flows incl. airplane mode | Happy + offline paths |
| Web E2E | Playwright | Setup, search, trace, correction, export download | P0 flows |
| Golden files | pytest comparing CSV bytes and XLSX cell values | Export (see `fda-export-spec.md` §6) | Must pass; changes need approval |
| Chaos / sync | Scripted device simulator + fault-injection proxy (drop, duplicate, delay, reorder) | NFR-OFF-04, NFR-REL-01 | 0 lost / 0 duplicated |
| Performance | Locust/k6 for the API; synthetic 500k-event dataset; on-device timing harness | NFR-PERF-* | Budgets met |
| Security | `security-review`, pip-audit / pnpm audit, cross-tenant suite, auth rate-limit tests | NFR-SEC-* | No high/critical |
| Accessibility | axe (web), manual review (mobile), glove/cold field test | NFR-UX-* | WCAG AA |

## Must-have test cases (non-exhaustive)
- **B-1:** `UPDATE cte_event …` and `DELETE …` raise at the DB level, even with the ORM bypassed.
- **B-2:** an app kill right after "Finish" → on restart the events exist locally and sync once.
- Duplicate `/sync/push` of the same batch 3× → exactly one batch in the DB; responses all succeed.
- Same TLC string from two suppliers → two lots; ship prompts a choice.
- Outbound TLC unknown offline but known on the server → the server creates a linkage resolution and clears the flag.
- Clock skew of 10 min → `clock_skew` flag, ordering by device time preserved, `server_received_at` recorded.
- Facility A token requesting a facility B event/lot/export/media → 404 (no existence leak).
- Lot codes `000123`, `A-882 `, `a882`, GS1 `(10)A882` → normalized per the vectors; the raw value is preserved.
- Export across a DST boundary → correct local dates.
- Starter scan cap exceeded → scan still saved; owner notified.

## Traceability matrix
`docs/07-quality/traceability-matrix.md` (create in Phase 1): `Requirement ID → test file::test name → status`. CI can generate it by scanning test names for IDs.

## CI pipeline (order)
1. Lint/format/type (all packages) → 2. Unit + vectors → 3. Integration (Postgres) → 4. Contract → 5. Golden export → 6. Web E2E (on PR to main) → 7. Mobile E2E (nightly + release) → 8. Perf/chaos (nightly + release).
