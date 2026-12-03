# Phase 5 — Deployment & Release

**Goal:** ship safely to the pilot customers, with the ability to roll back.
**Skills:** `engineering:deploy-checklist`, `engineering:documentation`, `security-review`.

## Release process
1. Freeze → release branch `release/x.y.z` → tag.
2. Run `engineering:deploy-checklist`. It must cover at least:
   - [ ] CI green on the tag; migrations reviewed (additive; compliance tables untouched — Law D-9)
   - [ ] DB backup taken and PITR verified before migrating
   - [ ] Storage lifecycle rules respect retention (NFR-RET-01)
   - [ ] Secrets present in the target env; no debug flags
   - [ ] Sentry release created; alerts configured (API 5xx, sync failure rate, export failures, unsynced > 24 h)
   - [ ] Rollback plan: previous container image + mobile OTA rollback (EAS Update) + DB is forward-only (so feature-flag off instead)
3. Deploy the API/worker → smoke tests (login, push, pull, export) on prod with an internal test facility.
4. Mobile: EAS Build → internal testing (TestFlight / Play internal) → staged rollout. JS-only fixes go via EAS Update to a channel.
5. Web: deploy static build; cache-bust.
6. Announce to the pilot customers with release notes (plain language).

## Pilot onboarding (white-glove, $299 package)
- Facility setup, CSV imports, product FTL tagging, crew invites, printed quick-start cards (EN/ES), a 15-minute crew training at the dock, and a first mock audit with the owner.

## Environments
`dev` (local) → `staging` (synthetic data, release candidates) → `prod`. **Never use real customer data in dev or staging.**

## Exit gate
- [ ] Deploy checklist signed
- [ ] Smoke tests pass on prod
- [ ] Pilot facilities onboarded and first real receive/ship synced
