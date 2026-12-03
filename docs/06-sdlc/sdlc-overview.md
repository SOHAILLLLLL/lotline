# SDLC Overview

LotLine follows a **gated, iterative SDLC**. The phases run in order for the MVP, and then each milestone (M1–M6) loops through Design → Implement → Test → Release in 1–2 week iterations. A phase is complete only when its **exit gate** is met and recorded below.

```
 Phase 0        Phase 1         Phase 2        Phase 3          Phase 4        Phase 5         Phase 6
 PLANNING  ──▶  REQUIREMENTS ─▶ DESIGN    ──▶  IMPLEMENTATION ─▶ TESTING  ──▶  DEPLOYMENT ──▶  MAINTENANCE
 discovery      PRD/NFR valid.  UX + arch      milestones M0-M6   QA, pilot UAT  release, pilot  ops, feedback
     ▲                                              │  ▲                                          │
     └──────────────── feedback / change requests ──┴──┴──────────────────────────────────────────┘
```

| Phase | File | Main deliverables | Exit gate (summary) | Status |
|---|---|---|---|---|
| 0 Planning | [phase-0-planning.md](phase-0-planning.md) | Vision, problem, personas, market, business model, risks | Problem validated with ≥ 5 wholesaler interviews; BLOCKER questions owned | **Docs done; interviews pending** |
| 1 Requirements | [phase-1-requirements.md](phase-1-requirements.md) | PRD, NFRs, out-of-scope, regulatory verification | Regulatory **[VERIFY]** items resolved; FDA template reconciled; PRD signed off | **Drafted** |
| 2 Design | [phase-2-design.md](phase-2-design.md) | UX wireframes/prototype, architecture, data model, API, ADRs, test strategy | Design review passed; dock usability test on prototype (n ≥ 5) | Drafted (arch); UX pending |
| 3 Implementation | [phase-3-implementation.md](phase-3-implementation.md) | Code per milestone, tests, docs | Each story meets the Definition of Done | **M0 in progress** (backend done) |
| 4 Testing | [phase-4-testing.md](phase-4-testing.md) | Test runs, field test, mock audit, security review | All P0 ACs pass; zero data-loss chaos tests; mock audit 100 % | Not started |
| 5 Deployment | [phase-5-deployment.md](phase-5-deployment.md) | Prod infra, store releases, pilot onboarding | Deploy checklist green; rollback tested | Not started |
| 6 Maintenance | [phase-6-maintenance.md](phase-6-maintenance.md) | Monitoring, incidents, feedback loop, tech-debt | Ongoing | — |

Cross-cutting: [skills-matrix.md](skills-matrix.md) (which skill to use for which task) · [roadmap-and-backlog.md](roadmap-and-backlog.md) · [definition-of-done.md](definition-of-done.md).

## Rules for agents working across phases
1. **Know your phase.** Do not write production code while the task's requirement is still in Phase 1 with open **[VERIFY]** or BLOCKER items. You may build spikes or prototypes in `spikes/`, clearly labelled.
2. **Artifacts live in the repo** under `docs/` (Markdown). Diagrams use Mermaid or ASCII.
3. **Changes flow backwards explicitly.** If implementation reveals a requirement gap, open a change request (update the PRD with a new or changed ID plus a changelog line), then continue.
4. **Each phase uses its skills** from the skills matrix. Record which skill or process you used in the PR or report.

## Document change log
| Date | Change | By |
|---|---|---|
| 2026-12-03 | Initial knowledge base created from pitch transcript | Agent |
| 2026-12-03 | M0 started at the founder's request **before the Phase 2 exit gate** (usability test, spikes S1–S3). Allowed because M0 stories carry no [VERIFY]/BLOCKER items. Phase 2 work still has to finish before M2 | Agent |
