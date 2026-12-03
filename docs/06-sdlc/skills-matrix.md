# Skills Matrix — Required Skills per SDLC Task

Two kinds of skills:
- **Agent skills**: Claude Code skills/commands available in this environment (invoke via the Skill tool or `/name`). Use them; don't improvise a process they already define (Law G-8).
- **Competencies**: human or agent knowledge the task demands. If the competency is missing, read the referenced doc first or escalate.

| Phase | Task | Agent skill(s) to use | Competencies required | Key inputs → outputs |
|---|---|---|---|---|
| 0 Planning | Customer discovery interview plan & guide | `design:user-research` | Food wholesale ops, FSMA 204 basics, interviewing | personas.md → `docs/research/interview-guide.md` |
| 0 Planning | Synthesize interviews into insights | `design:research-synthesis` | Qualitative analysis | notes → `docs/research/synthesis.md`, persona updates |
| 0 Planning | Market / competitor / regulation research | `anthropic-skills:deep-research` | Regulatory reading (21 CFR 1 Subpart S), SaaS market analysis | → updates to regulatory & market docs, citations |
| 1 Requirements | Write or refine PRD stories with testable ACs | (no dedicated skill) — follow `prd-mvp.md` format | Product management, FSMA KDE/CTE knowledge | PRD, NFR |
| 1 Requirements | Regulatory verification of KDEs/export columns | `anthropic-skills:deep-research` + **human compliance review** | Regulatory compliance | regulatory doc, export spec (resolve Q-01, Q-02) |
| 1 Requirements | UX copy for dock screens & errors | `design:ux-copy` | Plain-language writing, low-literacy & bilingual design | `docs/design/copy-deck.md` |
| 2 Design | System / API / data design | `engineering:system-design` | Distributed/offline systems, relational modelling | architecture docs |
| 2 Design | Record a technology decision | `engineering:architecture` (ADR) | Trade-off analysis | `docs/05-architecture/adr/ADR-xxx.md` |
| 2 Design | Design system (tokens, glove-size components) | `design:design-system` | Mobile UI, accessibility | `docs/design/design-system.md` |
| 2 Design | Critique wireframes / prototype | `design:design-critique` | Usability heuristics, field conditions | review notes |
| 2 Design | Accessibility audit of designs | `design:accessibility-review` | WCAG 2.1 AA, motor/vision constraints (gloves, cold) | a11y report |
| 2 Design | Design → dev handoff specs | `design:design-handoff` | — | `docs/design/handoff/*.md` |
| 2 Design | Test strategy & plan | `engineering:testing-strategy` | Test pyramid, offline/chaos testing, golden files | `docs/07-quality/testing-strategy.md` |
| 3 Implementation | Build features (mobile/web/api) | (core coding) + `engineering:documentation` for READMEs/API docs | React Native/Expo, VisionCamera/ML Kit, SQLite, React, Django/DRF, PostgreSQL, Celery, openpyxl | code + tests |
| 3 Implementation | LLM OCR fallback adapter | `claude-api` (if a Claude provider is evaluated) + ADR-004 | Vision LLM prompting, JSON schema validation | `services/api/ocr/` |
| 3 Implementation | Debug failures | `engineering:debug` | Reproduce → isolate → fix | fix + regression test |
| 3 Implementation | Review own diff before PR | `code-review`, `simplify` | — | review findings fixed |
| 3 Implementation | Launch / see the app running | `run` | Expo dev builds, docker-compose | screenshots / verification |
| 4 Testing | Security review of changes | `security-review` | OWASP ASVS, mobile security, multi-tenancy | security report |
| 4 Testing | Code review gate | `code-review` (`engineering:code-review` for PR URLs) | — | approved PR |
| 4 Testing | Accessibility check on the built app | `design:accessibility-review` | — | a11y report |
| 4 Testing | Pilot usability test synthesis | `design:research-synthesis` | — | findings → backlog |
| 5 Deployment | Pre-release verification | `engineering:deploy-checklist` | Release engineering, migrations, EAS submit | signed checklist |
| 5 Deployment | Onboarding / runbooks / user guides | `engineering:documentation` | Technical writing | `docs/runbooks/*`, help articles |
| 6 Maintenance | Production incident | `engineering:incident-response` | On-call, triage, comms | postmortem |
| 6 Maintenance | Tech-debt review (each milestone) | `engineering:tech-debt` | Refactoring | `docs/tech-debt.md` |
| 6 Maintenance | Status updates | `engineering:standup` | — | standup notes |
| Any | Cloud session needs network/env setup | environment tools / `read_documentation` | — | — |

## Competency checklist by role (for staffing or agent self-check)

| Area | Must know before touching it |
|---|---|
| **Domain** | FSMA 204 CTE/KDE/TLC concepts (`regulatory-context-fsma204.md`), glossary, why this is not inventory |
| **Mobile** | Expo dev builds/EAS, VisionCamera frame processors, ML Kit barcode + text recognition, GS1-128 Application Identifiers, SQLite transactions, background sync, haptics/audio, i18n |
| **Web** | React + TS, TanStack Table/Query, accessible components, large-table UX, file downloads |
| **Backend** | Django/DRF, PostgreSQL constraints/triggers/RLS, idempotent APIs, Celery, openpyxl streaming, presigned URLs, OpenAPI |
| **Quality** | pytest/hypothesis, Jest/Vitest, Playwright, Maestro, golden-file testing, chaos testing of sync |
| **Security** | JWT/device binding, Argon2id, tenancy isolation, OWASP ASVS L2, secrets management |
| **Ops** | Docker, Terraform, managed Postgres backups/PITR, Sentry, cost monitoring |
