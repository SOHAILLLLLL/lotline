# Security & Privacy

## Assets to protect
1. **Compliance records** (events, lots, captures): integrity and availability for ≥ 24 months matter most.
2. Customer business data: supplier and customer lists (commercially sensitive), invoices/BOL photos.
3. Worker PII: names and phone numbers.
4. Credentials: owner passwords, worker PINs, device tokens, cloud keys.

## Threats (STRIDE-lite) and controls

| Threat | Example | Controls |
|---|---|---|
| Spoofing | Ex-worker logs in on a shared phone | Device-bound tokens, PIN + lockout, owner deactivation/device revoke, short-lived JWT |
| Tampering | Someone edits records after an outbreak | Append-only tables (DB triggers + privileges), audit log, export SHA-256, correction chains |
| Repudiation | "I didn't ship that lot" | Per-user identity on every event (user, device, app version, timestamps) |
| Information disclosure | Facility A sees facility B's customers | Central tenant scoping + Postgres RLS + cross-tenant tests; presigned URLs ≤ 15 min; private buckets |
| Information disclosure | Lost phone with offline data | OS device encryption required; evaluate SQLCipher (Q-14); remote device revoke; local data purged after sync + logout |
| Denial of service | Export endpoint abuse | Rate limits, async jobs, per-facility quotas |
| Elevation of privilege | Dock worker calls the export API | RBAC on every endpoint; tests per role |
| Third-party exposure | Label photos sent to an LLM vendor | Opt-in, crop only, no PII, vendor DPA, provider abstraction (ADR-004) |

## Controls checklist
- TLS 1.2+; HSTS; secure cookies (web); CORS allowlist; CSRF on cookie-auth endpoints.
- Argon2id for passwords and PINs; login and PIN rate limiting; lockouts audited.
- Secrets in a cloud secret manager; `.env.example` only in git; secret scanning in CI.
- Dependencies pinned; weekly audit; Renovate/Dependabot.
- Logs: no PINs, tokens, full phone numbers or photo URLs; IDs only. Sentry PII scrubbing on.
- Backups encrypted; restore drill quarterly.
- Admin (support) impersonation requires a reason and is audit-logged and visible to the owner.

## Privacy
- Data minimization (Law F-3). Worker PII limited to name and phone.
- Customer data is never used to train models; LLM vendors must contractually not retain or train on it (Q-15).
- On customer cancellation: compliance records are retained for the legal period in read-only, exportable form (Q-11), then deleted on request with a certificate.
- Worker deletion requests: pseudonymize the user record; events retain the opaque user id (ADR-005).

## Release gate
`security-review` skill run on the release diff + dependency audit + cross-tenant suite green + no open high/critical findings.
