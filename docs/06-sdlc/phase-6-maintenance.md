# Phase 6 — Operations & Maintenance

**Goal:** keep records safe and the dock flowing; learn from usage; feed the next iteration.
**Skills:** `engineering:incident-response`, `engineering:tech-debt`, `engineering:debug`, `engineering:standup`, `design:research-synthesis`.

## Operating cadence
| Cadence | Activity |
|---|---|
| Continuous | Alerts: API errors, **devices unsynced > 24 h**, export failures, backup failures, cost anomalies |
| Daily | Triage new errors and support tickets |
| Weekly | Pilot check-in calls; review `needs_review` volumes per facility (a signal of UX problems) |
| Per milestone | `engineering:tech-debt` review; dependency updates; security patching |
| Monthly | Cost per facility vs NFR-COST-01; usage metrics vs success metrics in product-vision §6 |
| Quarterly | Backup restore drill; access review; **regulatory watch** (FDA updates on FSMA 204, compliance date, template changes) |

## Incident severities
| Sev | Example | Response |
|---|---|---|
| SEV1 | Data loss or corruption; cross-tenant exposure; export broken while a customer has an active FDA request | Immediate; `engineering:incident-response`; notify affected customers; postmortem within 5 days |
| SEV2 | Sync down; dock flow broken for one platform | < 4 h |
| SEV3 | Degraded performance; non-critical bug | Next iteration |

**Customer FDA-request support:** if a customer reports an active FDA request, treat any LotLine issue blocking their export as SEV1, and offer a manual assisted export.

## Feedback → backlog
Support tickets, pilot interviews and analytics are synthesized monthly (`design:research-synthesis`) into backlog items. Regulatory changes always create a P0 review item.
