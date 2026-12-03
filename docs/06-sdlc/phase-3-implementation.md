# Phase 3 — Implementation

**Goal:** build the milestones M0–M6 (see `roadmap-and-backlog.md`) to the Definition of Done.
**Skills:** core coding, `engineering:debug`, `code-review`, `simplify`, `run`, `engineering:documentation`, `claude-api` (only for the LLM-adapter work if Claude is evaluated).

## Workflow per story (mandatory)
1. Pick the next story from the current milestone (in priority order; respect dependencies).
2. Follow the operating loop in `CLAUDE.md`: Understand → Plan → **Test first** → Implement → Verify → Document → Report.
3. Branch: `feat/<REQ-ID>-<slug>`. Commit: `feat(scope): summary [REQ-ID]`.
4. Before opening a PR: run lint, type-check and all tests locally; run `code-review` on your diff and fix the findings; run `simplify` for cleanup.
5. The PR description includes the enforcement checklist from `DEVELOPMENT_LAWS.md`.
6. CI must be green. Merge only after review.

## Build order inside a feature (vertical slice)
`domain (pure + tests)` → `DB schema/migration + constraint tests` → `service + API + contract tests` → `client (mobile/web) + UI tests` → `E2E` → `docs`.

## Implementation guardrails (quick reference — the laws win if this differs)
- Domain functions are pure, typed and deterministic (normalize TLC, parse GS1, build export rows, link lots).
- Never acknowledge a scan before the SQLite commit.
- No `UPDATE`/`DELETE` on compliance tables; migrations are additive.
- Every list or query goes through the facility-scoped manager.
- UI strings go through i18n keys.
- Feature flags only for P1 features under evaluation (LLM fallback), named `ff_<name>`, with a cleanup issue.

## Local dev environment (to be created in M0)
- `docker compose up` → Postgres, Redis, API, worker, MinIO (S3-compatible).
- `pnpm dev:web`, `pnpm dev:mobile` (EAS dev build on device or emulator).
- Seed command creates a demo facility, partners, products and 2 years of synthetic events.

## Exit gate (per milestone)
- [ ] All milestone stories meet the Definition of Done
- [ ] Milestone demo recorded (screens/video) and verified with `run`
- [ ] `engineering:tech-debt` review appended to `docs/tech-debt.md`
