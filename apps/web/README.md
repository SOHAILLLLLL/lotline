# LotLine dashboard (`apps/web`)

React 19 + Vite 8 + Tailwind CSS 4 + TanStack Query + React Router 8, for owners and managers. Read the repo-root `CLAUDE.md` and `DEVELOPMENT_LAWS.md` first.

## Run
```bash
make api-dev        # API on :8000 (from the repo root)
make web            # dashboard on http://localhost:5173; /api is proxied to :8000
```
In production, serve `dist/` and the API from **one origin** (a reverse proxy routes `/api/*` to Django). The build adds a strict Content-Security-Policy.

## Check
```bash
pnpm typecheck && pnpm lint && pnpm test && pnpm build
```

## Layout
| Path | What |
|---|---|
| `src/pages/` | Sign-in, sign-up, facility, team, phones, layout |
| `src/auth/` | Session store (ADR-008), restore on page load |
| `src/api/` | Typed client, `authFetch` (refresh on 401), `call()` → data or `ApiRequestError`, error messages |
| `src/components/` | Accessible form fields, buttons, alerts, dialog |
| `src/i18n/locales/en.json` | Every user-facing string (Law C-7) |
| `test/` | Vitest + Testing Library; `fakeServer.ts` runs through the real client |
