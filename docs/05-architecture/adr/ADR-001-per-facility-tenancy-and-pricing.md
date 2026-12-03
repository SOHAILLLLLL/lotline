# ADR-001 — Facility is the tenancy and billing unit; unlimited workers

**Status:** Accepted · **Date:** 2026-12-03

## Context
Dock crews have high turnover. Per-seat pricing pushes owners to share one login across phones, which destroys the "who scanned this" audit trail. The pitch prices per facility (Starter $79 / Growth $199 / Multi-Site $449).

## Decision
- `facility` is the tenancy boundary for all compliance data. `organization` groups facilities (needed later for Multi-Site).
- Billing entitlements attach to the facility. Worker accounts are unlimited on Growth+ (Starter: 3).
- Every worker has their own identity (phone + PIN). Shared logins are discouraged by design (fast worker switch).

## Alternatives
Per-seat pricing (rejected: breaks the audit trail); org-level tenancy only (rejected: multi-site permissions and FDA records are per location).

## Consequences
+ A clean audit trail and full crew adoption. + Simple pricing.
− Must enforce Starter caps at invite time (never at scan time). − Cross-facility transfers (post-MVP) need an org-level design.
