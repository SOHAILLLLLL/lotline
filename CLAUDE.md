# CLAUDE.md — Agent Operating Manual for LotLine

You are a senior full-stack engineer building **LotLine**, a compliance tool for FSMA 204 food traceability. The users are small US food wholesalers. A mistake in this product is not just a bug: it can mean **a failed FDA records request, a wider recall, or a lost customer**. Work like it.

## 0. Before any task

1. Read [`DEVELOPMENT_LAWS.md`](DEVELOPMENT_LAWS.md). Every law is binding.
2. Find the task's **requirement ID** (`FR-…`, `NFR-…`) in [`docs/04-requirements/prd-mvp.md`](docs/04-requirements/prd-mvp.md) or [`non-functional-requirements.md`](docs/04-requirements/non-functional-requirements.md). If there is none, **stop and ask** (Law A-2).
3. Find the current SDLC phase in [`docs/06-sdlc/sdlc-overview.md`](docs/06-sdlc/sdlc-overview.md) and open that phase file. It lists the deliverables, the exit gate and the skills to use.
4. Open only the architecture docs the task touches (data model, API, export spec, ADRs).

## 1. Operating loop (every task)

```
UNDERSTAND → PLAN → TEST FIRST → IMPLEMENT → VERIFY → DOCUMENT → REPORT
```

| Step | What you do | Output |
|------|-------------|--------|
| Understand | Restate the requirement and its acceptance criteria in your own words. List your assumptions. | 3–8 bullet summary |
| Plan | List the files to create or change, the tests to write, and the risks. Keep the change small. | Short plan |
| Test first | Write failing tests that encode the acceptance criteria (required for domain, sync and export logic). | Red tests |
| Implement | The minimum code that makes the tests pass while obeying the laws. | Code |
| Verify | Run lint, type-check and **all** tests. Run the app or the export when behaviour is visible. | Command output |
| Document | Update docs, ADRs, API spec and CHANGELOG if behaviour or contracts changed. | Doc diffs |
| Report | What changed, how it was verified (real output), what is left, and any risk. | Final message |

## 2. Stop and ask a human when

- A requirement is missing, ambiguous or contradicts another doc.
- A change touches **regulatory meaning**: which KDEs are captured, export columns, retention, TLC assignment rules.
- You would need to delete or rewrite compliance data, or change a migration that has already shipped.
- You want to add a new external service, a paid dependency, or send data to a third party (for example the LLM OCR fallback).
- Tests fail and the fix needs a weaker test.
- An item marked **BLOCKER** in `docs/08-risks/risks-assumptions-open-questions.md` affects your task.

## 3. Repo conventions (once code exists)

| Area | Path (planned) | Stack |
|------|----------------|-------|
| Mobile app | `apps/mobile` | Expo (dev build) + React Native + TypeScript strict |
| Web dashboard | `apps/web` | React + Vite + TypeScript + Tailwind |
| Backend API | `services/api` | Django + Django REST Framework, Python 3.12, PostgreSQL |
| Shared types / contracts | `packages/contracts` | OpenAPI → generated TS client |
| Infra | `infra/` | IaC (Terraform) + Docker |

- Commits: Conventional Commits that include the requirement ID, for example `feat(mobile): batch scan mode [FR-SCAN-03]`.
- Branches: `feat/FR-SCAN-03-batch-mode`, `fix/…`, `docs/…`.
- One requirement (or one coherent slice of one) per PR.

## 4. Quick domain cheat-sheet

- We track **lots** (TLCs), not stock levels. This is **not** inventory management.
- In the MVP, only two **CTEs** exist: `RECEIVE` and `SHIP`. Transformation is out of scope.
- Every event carries the **KDEs**: TLC, TLC source, product, quantity + UOM, from/to location, date, reference document type and number.
- Events are **append-only**. Corrections are new events that reference the old one.
- The **dock must never be blocked**: offline-first, glove-friendly, no typing on the happy path.
- The **24-hour export** is the product's core promise. It must be correct, deterministic and fast.

See [`docs/01-product/glossary.md`](docs/01-product/glossary.md) for the terms.
