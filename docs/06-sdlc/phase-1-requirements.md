# Phase 1 — Requirements

**Goal:** a complete, testable, regulation-verified definition of the MVP.
**Skills:** `anthropic-skills:deep-research` (regulatory verification), `design:ux-copy`, human compliance review.

## Inputs
Phase 0 outputs; `regulatory-context-fsma204.md`.

## Activities
1. ✅ Draft the functional requirements (`prd-mvp.md`) with IDs and acceptance criteria.
2. ✅ Draft NFRs and out-of-scope.
3. ⬜ **Regulatory verification:** resolve every **[VERIFY]** tag against 21 CFR Part 1 Subpart S and FDA guidance. Cite section numbers in the regulatory doc.
4. ⬜ **Reconcile the export columns** with FDA's sortable spreadsheet template (Q-02) → update `fda-export-spec.md` v1.0.
5. ⬜ Apply Phase 0 findings to priorities (e.g., move Spanish to P0 or FR-SCAN-04 to P0 if the label reality requires it).
6. ⬜ Build a **requirements traceability matrix** skeleton: `docs/07-quality/traceability-matrix.md` (FR → tests).
7. ⬜ Sign-off review with the founder/PM and one compliance advisor.

## Requirement writing rules
- Format: `ID | Priority | Requirement | Acceptance criteria`. ACs must be observable and testable.
- One behaviour per requirement. No implementation detail unless it is a constraint.
- Every regulatory field cites the regulatory doc section.
- Changing a P0 requirement after sign-off needs a changelog line and an impact note.

## Exit gate
- [ ] No open [VERIFY] tags on P0 requirements
- [ ] Export spec v1.0 reconciled with the FDA template
- [ ] All P0 requirements have testable ACs
- [ ] Signed off (name + date recorded in `sdlc-overview.md` change log)
