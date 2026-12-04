# ADR-008 — Dashboard session: access token in memory, refresh token in sessionStorage

**Status:** Accepted · **Date:** 2026-12-04

## Context
The web dashboard (owners and managers) talks to the JWT API, which returns `access` (15 min) and `refresh` (30 days, rotating, blacklisted on rotation and logout). Options for keeping the session in a browser:

| Option | Survives reload | XSS exposure | Extra work |
|---|---|---|---|
| Memory only | No (re-login on every reload) | Lowest | None |
| `localStorage` | Yes, across tabs and restarts | Readable by any injected script, for up to 30 days | None |
| `sessionStorage` | Yes, until the tab closes | Readable by injected script while the tab is open | None |
| httpOnly cookie via a backend-for-frontend | Yes | Not readable by script | Cookie auth, CSRF protection, same-site deployment |

## Decision
- The **access token stays in memory** only.
- The **refresh token and the signed-in user's name/role go in `sessionStorage`**, so a reload keeps the user signed in and closing the tab ends the session.
- Production builds ship a **strict Content-Security-Policy** (`script-src 'self'`, no inline or third-party scripts; see `apps/web/vite.config.ts`) to make XSS, the main risk to `sessionStorage`, much harder.
- An expired access token is renewed transparently: on a 401, one shared refresh, then one retry (`apps/web/src/api/authFetch.ts`). A refused refresh ends the session.

## Alternatives rejected for now
- `localStorage`: a stolen refresh token would stay usable across browser restarts.
- Memory only: owners would re-enter their password on every reload.
- httpOnly cookie: the most secure; revisit before general availability (it needs CSRF protection and the API and dashboard on one site). Tracked in Q-18.

## Consequences
+ Simple, works with the existing API, survives reloads.
− A successful XSS could read the refresh token while the tab is open. Mitigations: CSP, React escaping, no `dangerouslySetInnerHTML`, refresh rotation + blacklist, sign-out revokes server-side.
