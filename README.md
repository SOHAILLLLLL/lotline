# LotLine — Project Knowledge Base

> **One-liner:** Dock workers scan lot codes on their phones, and LotLine builds the FDA's 24-hour sortable traceability spreadsheet for you. It is for small produce, seafood and deli/cheese wholesalers who don't have an ERP.

This folder holds **everything needed to build LotLine**: the product, the users, the regulation, the requirements, the architecture, the SDLC process and the rules for development. It is written so that an **LLM coding agent** (or a new human engineer) can read it and follow it.

---

## If you are an AI agent, read in this order

| # | File | Why |
|---|------|-----|
| 1 | [`CLAUDE.md`](CLAUDE.md) | How you work in this repo: the operating loop and the stop conditions |
| 2 | [`DEVELOPMENT_LAWS.md`](DEVELOPMENT_LAWS.md) | **Rules you must not break** |
| 3 | [`docs/01-product/product-vision.md`](docs/01-product/product-vision.md) | What we are building and why |
| 4 | [`docs/01-product/regulatory-context-fsma204.md`](docs/01-product/regulatory-context-fsma204.md) | The FDA rule this product exists for |
| 5 | [`docs/02-users/personas.md`](docs/02-users/personas.md) | Who uses it and the conditions they work in |
| 6 | [`docs/04-requirements/prd-mvp.md`](docs/04-requirements/prd-mvp.md) | What to build (requirement IDs) |
| 7 | [`docs/05-architecture/`](docs/05-architecture/) | How to build it |
| 8 | [`docs/06-sdlc/sdlc-overview.md`](docs/06-sdlc/sdlc-overview.md) | Which phase you are in, what to deliver, which skills to use |

Load other docs **only when your task needs them** (see Law G-3 on context hygiene).

---

## Folder map

```
lotline/
├── README.md                     ← you are here
├── CLAUDE.md                     ← agent operating manual (auto-loaded by Claude Code)
├── AGENTS.md                     ← pointer for other agent tools
├── DEVELOPMENT_LAWS.md           ← strict, non-negotiable development rules
├── CHANGELOG.md
├── Makefile                      ← developer commands (`make help`)
├── services/api/                 ← Django + DRF backend
├── apps/mobile/                  ← Expo dock app (phone setup, worker PIN login)
├── apps/web/                     ← React dashboard (sign-up, facility, team, phones)
├── packages/domain-ts/           ← TLC normalization + GS1 parser (TypeScript)
├── packages/contracts/           ← openapi.yaml, generated types, typed client, test vectors
└── docs/
    ├── 00-source/
    │   └── pitch-transcript.md           raw pitch conversation (unverified input)
    ├── 01-product/
    │   ├── product-vision.md             pitch, value proposition, positioning
    │   ├── problem-statement.md          the problems, with evidence and impact
    │   ├── regulatory-context-fsma204.md FSMA 204: FTL, CTEs, KDEs, 24h, 2-year retention
    │   └── glossary.md                   TLC, KDE, CTE, FTL, BOL, ...
    ├── 02-users/
    │   ├── personas.md                   users, their condition and situation
    │   ├── customers-and-market.md       ICP, buyers, stakeholders, market, competition
    │   └── user-flows.md                 step-by-step flows (setup, receive, ship, audit)
    ├── 03-business/
    │   └── business-model-and-pricing.md SaaS model, tiers, why customers pay
    ├── 04-requirements/
    │   ├── prd-mvp.md                    functional requirements + acceptance criteria
    │   ├── non-functional-requirements.md performance, offline, UX-in-the-cold, security
    │   └── out-of-scope.md               what we deliberately do NOT build
    ├── 05-architecture/
    │   ├── tech-stack.md                 chosen stack and the reasons
    │   ├── system-architecture.md        components, offline-to-cloud data flow
    │   ├── data-model.md                 tables, constraints, invariants
    │   ├── api-spec.md                   REST API contract
    │   ├── fda-export-spec.md            the 24-hour spreadsheet format
    │   ├── domain-rules.md               TLC normalization + GS1 parsing (shared spec)
    │   └── adr/                          architecture decision records
    ├── 06-sdlc/
    │   ├── sdlc-overview.md              phases, gates, artifacts
    │   ├── skills-matrix.md              required skills (agent + human) per task
    │   ├── phase-0-planning.md … phase-6-maintenance.md
    │   ├── roadmap-and-backlog.md        milestones, epics, stories
    │   └── definition-of-done.md
    ├── 07-quality/
    │   ├── testing-strategy.md
    │   └── security-and-privacy.md
    └── 08-risks/
        └── risks-assumptions-open-questions.md
```

## Quick start (developers)

Prerequisites: Python ≥ 3.12 with [uv](https://docs.astral.sh/uv/), Node 22 with pnpm 10, PostgreSQL 16 (or Docker).

```bash
cp .env.example .env          # local-only values
make setup                    # uv sync + pnpm install
make db-up                    # Postgres in Docker (or use your own on :5432)
make api-dev                  # migrate + API on http://localhost:8000/api/v1/health
make check                    # everything CI runs: lint, types, tests, drift checks
```

Code layout: `services/api` (Django API) · `apps/mobile` (Expo dock app, see its README) · `packages/domain-ts` (shared domain rules for the phone) · `apps/web` (owner/manager dashboard) · `packages/contracts` (OpenAPI schema, generated types, typed client, shared error helpers, test vectors). See `CHANGELOG.md`.

## Status

| Item | State |
|------|-------|
| Current SDLC phase | **Phase 3 — M0 built** (API, Expo dock app, web dashboard). Next: M1 reference data. Phase 0–2 validation items and the real-phone test (MT-01) still open |
| Code | API: auth (owner + device-bound worker PIN), facility, members, devices, audit log; shared TLC/GS1 rules in Python + TS |
| Blocking open questions | See [`docs/08-risks/risks-assumptions-open-questions.md`](docs/08-risks/risks-assumptions-open-questions.md), items marked **BLOCKER** |
