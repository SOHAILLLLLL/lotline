# LotLine — Strict Laws of Development

These laws are **binding** for every LLM agent and every human contributor.
- **MUST / MUST NOT** = no exceptions without a written, human-approved ADR.
- **SHOULD** = default; any deviation must be justified in the PR description.
- When two laws seem to conflict, the order is: **Section B (compliance) > C (dock) > F (security) > everything else.**

Violating a MUST law means the work is **not done**, however good the rest is.

---

## A. Source of Truth & Scope

- **A-1 — MUST read before writing.** Before you change code, read the relevant requirement, architecture docs and the existing code you will touch. Never edit a file you have not read.
- **A-2 — MUST trace every change to a requirement.** Every PR or commit references an ID (`FR-*`, `NFR-*`, `ADR-*`, or a bug ID). If no requirement covers the work, stop and ask. Do not invent scope.
- **A-3 — MUST NOT build what is out of scope.** `docs/04-requirements/out-of-scope.md` is a hard boundary. This includes no inventory counts, no accounting, no bin locations and no transformation CTE in the MVP.
- **A-4 — MUST NOT invent regulatory facts.** All FSMA 204 statements in code, UI copy or docs must trace to `docs/01-product/regulatory-context-fsma204.md`, which in turn cites 21 CFR Part 1 Subpart S or FDA guidance. The pitch transcript (`docs/00-source/`) is **not** a regulatory source.
- **A-5 — Docs and code move together.** If behaviour, an API contract, the data model or export columns change, update the matching doc **in the same PR**. Stale docs count as a bug.
- **A-6 — Decisions are recorded.** Any choice between real alternatives (library, pattern, schema shape) gets an ADR in `docs/05-architecture/adr/`. Never silently reverse an accepted ADR.

## B. Compliance & Data Integrity (highest priority)

- **B-1 — CTE events are append-only.** Never run `UPDATE` or `DELETE` on `cte_events`, `traceability_lots` or `scan_captures`. A correction is a new event with `supersedes_event_id` and a `correction_reason`. Enforce this at the DB level (revoke privileges and/or add a trigger), not only in application code.
- **B-2 — Never lose a scan.** A scan the worker has confirmed must be persisted to the local DB **before** the UI acknowledges it (beep or haptic). Sync must be at-least-once, and the server must be idempotent (`client_event_id` UUID with a unique constraint).
- **B-3 — Never silently alter a TLC.** Store the `raw_value` exactly as scanned or read **and** a `normalized_value`. Normalization rules are deterministic, documented and unit-tested. Never "auto-correct" a lot code with fuzzy matching.
- **B-4 — Machine-read data is unconfirmed until a human confirms it.** OCR, barcode parses and LLM-fallback results are *suggestions*. They become a record only after the worker confirms. Store the extraction source and confidence.
- **B-5 — Time is UTC and trustworthy.** Store timestamps in UTC (`timestamptz`), together with the facility timezone. Keep the device-captured time **and** the server-received time. Never trust the device clock alone for ordering. Flag clock skew greater than 5 minutes.
- **B-6 — Retention is at least 24 months; deletion is never automatic.** No code path, cron, lifecycle rule or cascade may remove compliance records or photos younger than the retention policy. S3/GCS lifecycle rules must be reviewed against NFR-RET-01.
- **B-7 — Tenant isolation is absolute.** Every query on tenant data is scoped by `facility_id` (or the org) and enforced in one place: a query manager, middleware or Postgres RLS. Tests must prove that facility A cannot read facility B's data.
- **B-8 — The export is deterministic and golden-tested.** The same data must produce a byte-identical CSV and a semantically identical XLSX (same sort, columns and formatting). Every change to the export must pass the golden-file tests in `fda-export-spec.md`. Changing a golden file requires human approval.
- **B-9 — Never block a record because of missing optional data.** Unknown lot on ship, missing reference document, or an unknown product: record it, flag it as `needs_review`, and surface it on the dashboard. Do not refuse to save.
- **B-10 — Audit every write.** Who (user_id, device_id), what, when and from where (client version) are recorded for every create and correction.

## C. Dock-Floor UX (the user wears gloves in a 34 °F cooler)

- **C-1 — Offline is the default, not an edge case.** Every dock flow (receive, ship, scan, confirm) must work fully with no network for at least 7 days and at least 5,000 queued events.
- **C-2 — No typing on the happy path.** Partners and products are picked from lists. Quantity uses large +/- steppers or a numeric pad. Text entry is a fallback only.
- **C-3 — Touch targets at least 56 dp; primary actions at least 64 dp tall**, in the thumb zone and usable in portrait with one hand.
- **C-4 — Every scan gives multi-sensory feedback.** A distinct sound plus haptic plus colour for success, duplicate, and needs-review. The worker should never have to read the screen to know a scan succeeded.
- **C-5 — No blocking modals mid-batch.** Problems are queued as flags and reviewed at "Finish". Batch mode never stops the flow.
- **C-6 — Readable in harsh conditions.** WCAG AA contrast at minimum (aim for AAA on the scan screen), a minimum body size of 18 sp, and a high-contrast theme. Never use colour alone to convey state.
- **C-7 — Plain language, i18n-ready.** All UI strings are externalized (no hard-coded copy). English ships first; the structure must support Spanish (see open question Q-07).
- **C-8 — Performance budget.** From scan to confirmation feedback takes under 1 s on a mid-range Android device (see NFR-PERF-01). On-device recognition comes first; the network is never on the critical path of a scan.

## D. Code Quality

- **D-1 — Types are strict.** TypeScript uses `"strict": true` and no `any` (use `unknown` and narrow). Python uses full type hints and `mypy --strict` on domain modules. No `# type: ignore` or `@ts-ignore` without an inline reason.
- **D-2 — Lint and format are enforced.** ESLint + Prettier for TS; Ruff (lint + format) for Python. CI fails on warnings.
- **D-3 — Keep it simple.** Write the simplest design that meets the requirement. No speculative abstractions, no unused config flags, no "future-proofing" without a requirement. Three similar lines are better than a premature abstraction.
- **D-4 — Domain logic is pure and lives in one place.** TLC normalization, KDE validation, lot linkage and export row building are pure functions in a domain module. They do not live in views, components or serializers.
- **D-5 — Small, focused changes.** Aim for PRs under ~400 changed lines (excluding generated files and lockfiles). One concern per PR.
- **D-6 — No dead code, no commented-out code, and no `TODO` without a linked issue ID.**
- **D-7 — Handle errors explicitly.** No bare `except:` and no swallowed promise rejections. User-facing errors say what happened and what to do next. Internal errors are logged with context (never with secrets or PII).
- **D-8 — Dependencies need a reason.** Before adding a package, check whether the stack already covers the need. Pin versions, prefer well-maintained libraries, and record why in the PR. No package that is abandoned (no release for more than 18 months) without an ADR.
- **D-9 — Migrations are forward-only and reviewed.** Never edit a migration that has been merged. Destructive migrations on compliance tables are forbidden (see B-1).
- **D-10 — Names come from the domain.** Use glossary terms (`tlc`, `cte_event`, `kde`, `reference_document`). Do not invent synonyms like `batch_id` for a TLC.

## E. Testing & Verification

- **E-1 — Test first for domain, sync and export logic.** Write the failing test from the acceptance criteria, then implement.
- **E-2 — Required test layers.** Unit (domain), integration (API + DB), contract (OpenAPI ↔ client), E2E (receive → ship → export), plus golden files (export). See `docs/07-quality/testing-strategy.md`.
- **E-3 — Coverage gates.** At least 90 % line and branch coverage on the domain, sync and export modules. At least 75 % overall. Coverage must never go down on a PR.
- **E-4 — MUST NOT weaken tests to go green.** Do not skip, `xfail`, delete or loosen an assertion to make CI pass. If a test is wrong, explain why and get approval.
- **E-5 — Report results truthfully.** Paste the actual command and the real result. Never claim "tests pass" without running them. If something was not verified, say so explicitly.
- **E-6 — Every bug fix comes with a regression test** that fails before the fix.
- **E-7 — Test offline and adverse paths**: airplane mode, sync interrupted halfway, duplicate push, clock skew, an unreadable label, and an app kill mid-batch.

## F. Security & Privacy

- **F-1 — No secrets in code, logs, tests or docs.** Use environment variables or a secret manager. `.env*` files are git-ignored. Commit an `.env.example` with placeholders only.
- **F-2 — AuthN/AuthZ.** Owner accounts use email + password (or magic link) and MFA-ready design. Dock workers use phone + PIN tied to a registered device. PINs are hashed with Argon2id and attempts are rate-limited. RBAC roles: `owner`, `manager`, `dock_worker`. Workers cannot export or view other facilities.
- **F-3 — Least data.** Collect only what FSMA 204 and operations need. Worker PII is limited to name and phone.
- **F-4 — Files are private.** Photos are stored in private buckets and accessed only through short-lived presigned URLs. No public ACLs.
- **F-5 — Third-party AI requires approval and minimization.** The LLM OCR fallback sends only the cropped label image, never worker or customer PII. It sits behind a provider interface, is off by default per facility, and is logged. See ADR-004.
- **F-6 — OWASP ASVS L2 mindset.** Validate all inputs on the server (never trust the client), use parameterized queries only, apply CSRF and CORS policy, set security headers, and rate-limit auth and export endpoints.
- **F-7 — Run a security review before every release** (`/security-review` skill + dependency audit). See `docs/07-quality/security-and-privacy.md`.

## G. Agent Behaviour (for the best LLM output)

- **G-1 — Plan before you code.** For any task larger than one trivial edit, write the plan first (files, tests, risks). For multi-step work, keep a task list and update it as you go.
- **G-2 — State your assumptions.** Every assumption is written in the PR or report. Assumptions that touch Section B require human confirmation.
- **G-3 — Context hygiene.** Load only the docs and files the task needs. Prefer targeted search over reading whole trees. Do not paste large files into responses.
- **G-4 — Cite locations.** When you explain code, reference it as `path/to/file.ts:42`.
- **G-5 — Don't hallucinate APIs.** If you are not sure a library function, flag or endpoint exists, check the installed version's docs or source before using it. Never fabricate command output, test results, URLs or package names.
- **G-6 — One task at a time, finished completely.** Finished means it meets the Definition of Done (`docs/06-sdlc/definition-of-done.md`). Do not leave half-implemented features behind flags without an issue.
- **G-7 — No placeholder code in "done" work.** No `pass`, `throw new Error("not implemented")`, fake data or mocked prod paths in a PR that claims to be complete.
- **G-8 — Use the right skill for the phase.** See `docs/06-sdlc/skills-matrix.md` (for example: `engineering:system-design` for design, `engineering:testing-strategy` for test plans, `code-review` and `security-review` before merge, `engineering:debug` for failures).
- **G-9 — Escalate, don't improvise, on the stop conditions** listed in `CLAUDE.md` §2.
- **G-10 — Leave the codebase better than you found it, within scope.** Fix what you touch. Log anything else you notice as a separate issue instead of expanding the PR.
- **G-11 — Be concise and structured in reports.** Cover what changed, why, how it was verified, and the open risks. No filler.
- **G-12 — Never take irreversible outward actions without approval**: deploying to production, running a migration on prod data, sending email or SMS to real users, publishing packages, or force-pushing shared branches.

---

## Enforcement checklist (copy into every PR description)

```
- [ ] Requirement ID(s): ...
- [ ] A: Read relevant docs; no out-of-scope work; docs updated in this PR
- [ ] B: No UPDATE/DELETE on compliance tables; idempotent; UTC; tenant-scoped; export goldens pass
- [ ] C: Works offline; no typing on happy path; ≥56dp targets; scan feedback; no blocking modals
- [ ] D: Strict types; lint clean; no dead code/TODO w/o issue; migration forward-only
- [ ] E: Tests written first for domain logic; coverage not reduced; real test output pasted
- [ ] F: No secrets; inputs validated server-side; authz checked; no PII to third parties
- [ ] G: Assumptions listed; Definition of Done met
```
