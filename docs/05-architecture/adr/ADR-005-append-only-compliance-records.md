# ADR-005 — Append-only compliance records with DB enforcement

**Status:** Accepted · **Date:** 2026-12-03

## Context
FSMA 204 records must be trustworthy for 2 years. Silent edits would undermine an FDA records request and the customer's legal position.

## Decision
`cte_event`, `cte_batch`, `traceability_lot`, `scan_capture`, `lot_linkage_resolution` and `audit_log` are insert-only. Corrections are superseding events with a reason. Enforcement uses (1) the app DB role having INSERT/SELECT only, and (2) `BEFORE UPDATE OR DELETE` triggers that raise. Exports and trace read the `v_current_cte_event` view.

## Consequences
+ A tamper-evident history and simple sync. + Corrections are auditable.
− "Fixing" data is more work (correction UI). − Schema changes need care (additive only on these tables). − GDPR/CCPA-style deletion of worker PII must be handled by pseudonymizing the `user` row, not by deleting events (Q-16).
