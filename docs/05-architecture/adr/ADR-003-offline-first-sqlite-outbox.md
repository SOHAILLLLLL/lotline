# ADR-003 — Offline-first with Expo SQLite + Drizzle + outbox

**Status:** Accepted · **Date:** 2026-12-03

## Context
Coolers and docks have dead zones. The pitch suggests "WatermelonDB or Expo SQLite". Our records are **immutable events** (append-only). Reference data (partners, products) is edited only on the web and read-only on devices.

## Decision
Use Expo SQLite with Drizzle ORM. Device writes go into domain tables plus an **outbox** within one transaction. A sync worker pushes the outbox (idempotent on `client_event_id`) and pulls reference data incrementally.

## Alternatives
- **WatermelonDB**: a strong two-way sync framework, but its strength (bidirectional mutable sync and conflict resolution) is unnecessary for append-only events, and it adds native config complexity under Expo. Rejected for the MVP; revisit if devices ever need to edit shared mutable data.
- **Realm/Atlas Device Sync**: vendor lock-in and deprecation risk. Rejected.

## Consequences
+ A simple, testable sync model with no update conflicts. + Full control of durability ordering (commit, then beep).
− We own the sync code, so it needs heavy chaos testing (NFR-OFF-04). − Need SQLite encryption (e.g., SQLCipher) evaluation for at-rest protection on lost devices (Q-14).
