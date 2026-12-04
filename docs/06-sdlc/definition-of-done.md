# Definition of Ready & Definition of Done

## Definition of Ready (before starting a story)
- [ ] Linked requirement ID(s) with testable acceptance criteria
- [ ] No open BLOCKER or [VERIFY] item affecting it
- [ ] Dependencies merged; designs/handoff available (for UI stories)
- [ ] Estimated, and small enough for one PR (~≤ 400 changed lines)

## Definition of Done (a story is done only when ALL are true)
**Functionality**
- [ ] All acceptance criteria implemented and demonstrably met
- [ ] Edge and adverse paths handled (offline, duplicates, missing data → flags, never blocking the dock)

**Quality**
- [ ] Tests written first for domain/sync/export logic; unit + integration (+ E2E where the flow changes)
- [ ] Lint, format and type-check clean; no new warnings
- [ ] Coverage gates met; coverage not reduced
- [ ] `code-review` run on the diff and findings resolved; `security-review` run if it touches auth, tenancy, uploads or exports

**Compliance & data**
- [ ] No UPDATE/DELETE paths on compliance tables; migrations additive
- [ ] Tenant scoping verified by a test
- [ ] Export golden files unchanged, or the change is approved (`export-format-change`)

**UX (for UI stories)**
- [ ] Touch targets, contrast and feedback rules (Laws C-3..C-6) checked
- [ ] Strings externalized (i18n)
- [ ] Verified on a real or emulated device with `run` (screenshot attached), or a manual check added to `docs/07-quality/manual-test-checklist.md` when no device is available

**Docs & delivery**
- [ ] Docs updated (PRD/API/data model/ADR/CHANGELOG as relevant)
- [ ] PR enforcement checklist completed; real test output included
- [ ] CI green; reviewed and merged
