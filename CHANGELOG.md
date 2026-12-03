# Changelog

All notable changes. Format: [Keep a Changelog](https://keepachangelog.com/en/1.1.0/). Entries reference requirement IDs.

## [Unreleased]

### Added — M0-10 Expo app shell (`apps/mobile`)
- Expo SDK 58 + Expo Router app with three screens: phone **setup** (owner/manager registers the device, then their session is discarded), worker **login** (recent workers → PIN, or number pad → PIN; FR-ADM-03 AC4) and **home** (RECEIVE/SHIP shown disabled until M2/M3, switch worker, offline banner).
- Session service with injected dependencies. Start-up never waits for the network: the stored session shows at once and the access token renews in the background and on every return to the foreground. Refresh tokens rotate, sign-out renews first so the server-side revoke works, and the phone resets when the server revokes it. Every request times out after 8 s (a stalled connection counts as offline).
- Device secret and worker refresh token in the OS keystore only; profile and recent workers in Expo SQLite via Drizzle with generated migrations.
- Glove-first design tokens (targets ≥ 56/64/76 dp, body text ≥ 18 sp, WCAG AAA contrast on every text pair), tested.
- i18next with typed keys; ESLint fails on hard-coded JSX text (Law C-7); a test keeps every language's keys and placeholders in sync.
- Tests: 97 Jest tests including real SQLite (node:sqlite + the app's migrations), session paths through the real typed API client, and screens rendered in Expo Router's in-memory router. CI also compiles the Android bundle with Metro.

### Added — M0 foundations
- **Backend** (`services/api`, Django 5.2 + DRF + PostgreSQL 16):
  - Owner sign-up creating organization, facility and owner role; facility profile with full FSMA "location description" validation (FR-ADM-01).
  - Owner/manager email + password login; JWT access/refresh with rotation and blacklist; logout.
  - Device registration (secret shown once) and dock-worker phone + PIN login bound to the device; 5-attempt / 5-minute lockout; PIN reset; Argon2id hashing (FR-ADM-03).
  - Roles `owner` / `manager` / `dock_worker` with RBAC; per-facility deactivation; device revocation applied on the next request (FR-ADM-04).
  - Tenant isolation: facility taken only from the token, `FacilityOwnedModel` + `FacilityScopedAPIView`, cross-tenant 404 tests (Law B-7).
  - Append-only audit log enforced by database triggers (Law B-1, B-10); `GET /api/v1/health`.
  - Uniform error envelope `{"error": {code, message, details}}`.
- **Shared domain rules** (Law B-3): TLC normalization and GS1 parsing in Python and TypeScript, both verified by the same JSON vectors (`packages/contracts/test-vectors`); spec in `docs/05-architecture/domain-rules.md`.
- **Contracts**: committed `openapi.yaml`, generated TS types, typed `openapi-fetch` client; CI fails if either is stale.
- **Tooling**: pnpm + uv monorepo, ruff, mypy (strict on domain), ESLint strict-type-checked, Prettier, Vitest, pytest + hypothesis, coverage gates, GitHub Actions CI, pre-commit, Makefile, docker-compose (Postgres + API), API Dockerfile.

### Security
- Test settings ignore any ambient `DATABASE_URL` and use only `LOTLINE_TEST_DATABASE_URL`, so tests can never touch a real database.
- Production refuses to start with a `DJANGO_SECRET_KEY` shorter than 50 characters; HTTPS redirect and HSTS when `DEBUG` is off.
- Auth rate limits (including token refresh) use a shared database cache and only trust `X-Forwarded-For` up to `LOTLINE_NUM_PROXIES` hops; audit IPs use the same rule.
- Worker login spends the same hashing time for unknown phones as for wrong PINs (no phone enumeration by timing).
- Unique-email/phone races return 409 instead of 500; PINs must be exactly 4–6 ASCII digits.
