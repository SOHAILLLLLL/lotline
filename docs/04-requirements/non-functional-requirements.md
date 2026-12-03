# Non-Functional Requirements

| ID | Category | Requirement | How verified |
|---|---|---|---|
| **NFR-PERF-01** | Performance | Scan → feedback (sound/haptic/visual) **< 1 s** p95 on a mid-range Android (e.g., 4 GB RAM, 2021-era SoC) and iPhone 11+. Recognition on-device. | Device perf test on reference phones |
| NFR-PERF-02 | Performance | App cold start to the RECEIVE/SHIP home screen < 3 s on a mid-range Android. | Device test |
| NFR-PERF-03 | Performance | FDA export of 2 years of data for a Growth facility (assume ≤ 500k events) **< 60 s**; single-lot export < 5 s. | Load test with synthetic data |
| NFR-PERF-04 | Performance | Dashboard filter/search p95 < 1.5 s on the same dataset. | Load test |
| **NFR-OFF-01** | Offline | All dock flows fully functional with **no network**. | E2E in airplane mode |
| NFR-OFF-02 | Offline | Device stores ≥ 5,000 queued events + ≥ 500 photos (compressed) for ≥ 7 days. | Soak test |
| NFR-OFF-03 | Offline | In-progress batch drafts persist across app kill, OS restart and battery death. | Kill-test |
| NFR-OFF-04 | Offline | Sync converges: after reconnect, the server contains exactly one copy of each event (idempotency), regardless of retries or duplicate pushes. | Chaos test (duplicate/interrupted pushes) |
| **NFR-REL-01** | Reliability | **Zero data loss** for confirmed scans (local durability before ack; at-least-once sync). | Fault-injection tests |
| NFR-REL-02 | Reliability | API availability ≥ 99.5 % monthly (MVP). Export endpoint is prioritized. | Uptime monitor |
| NFR-REL-03 | Reliability | Daily DB backups + point-in-time recovery (≥ 7 days); quarterly restore drill. | Drill log |
| **NFR-RET-01** | Retention | Compliance records + photos retained **≥ 24 months + 90 days**; never auto-deleted; retained even after cancellation (read-only, Q-11). | Lifecycle-policy review; test |
| NFR-RET-02 | Integrity | Compliance tables are append-only at the DB level. | Trigger/permission tests |
| **NFR-SEC-01** | Security | TLS 1.2+ everywhere; encryption at rest (DB, object storage, device DB where the platform supports it). | Config review |
| NFR-SEC-02 | Security | Tenant isolation enforced centrally; cross-tenant access tests in CI. | Tests |
| NFR-SEC-03 | Security | OWASP ASVS L2 controls for the web/API; rate limiting on auth & export. | Security review |
| NFR-SEC-04 | Security | Audit log for auth events, exports, corrections, admin impersonation. | Tests |
| **NFR-UX-01** | Usability | Glove-friendly: touch targets ≥ 56 dp; primary buttons ≥ 64 dp; spacing ≥ 8 dp. | Design review + a11y audit |
| NFR-UX-02 | Usability | Readable in cold storage and on bright docks: WCAG AA minimum (AAA on scan screen); body ≥ 18 sp; high-contrast theme. | Accessibility review |
| NFR-UX-03 | Usability | Feedback never relies on colour alone (sound + haptic + icon + text). | Review |
| NFR-UX-04 | Usability | Happy-path receive/ship requires no free-text typing. | Flow test |
| NFR-UX-05 | Usability | A new dock worker completes a receive unaided after ≤ 5 min of instruction (usability test, n ≥ 5). | Usability test |
| NFR-UX-06 | Usability | Portrait, one-handed operation; works with a screen protector and wet screen (larger hit areas, no tiny swipe gestures). | Field test |
| NFR-I18N-01 | i18n | All strings externalized; English at launch; Spanish-ready (pluralization, longer strings). | Lint rule: no hard-coded strings |
| NFR-COMP-01 | Platform | Android 9+ (API 28) and iOS 15+ *(confirm in Q-06)*. Works on low-end devices with 3 GB RAM. | Device matrix |
| NFR-COMP-02 | Platform | Dashboard: latest 2 versions of Chrome, Edge, Safari, Firefox; ≥ 1280 px desktop primary; usable on a tablet. | Browser tests |
| NFR-OBS-01 | Observability | Structured logs, error tracking (mobile + web + API), sync-health metrics per device, export job metrics. No PII or TLC payloads in third-party logs beyond IDs. | Review |
| NFR-COST-01 | Cost | Infra + third-party cost per Growth facility < $10/mo at expected volume (LLM fallback included). | Cost dashboard |
| NFR-MAINT-01 | Maintainability | Domain logic coverage ≥ 90 %; overall ≥ 75 %; CI < 15 min. | CI |
