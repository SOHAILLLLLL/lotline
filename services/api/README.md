# LotLine API (`services/api`)

Django 5.2 + Django REST Framework + PostgreSQL 16. Read `../../CLAUDE.md` and `../../DEVELOPMENT_LAWS.md` before changing anything.

## Run
```bash
uv sync
export DJANGO_SECRET_KEY=<50+ random chars> DJANGO_DEBUG=true \
       DATABASE_URL=postgres://lotline:lotline@localhost:5432/lotline
uv run python manage.py migrate
uv run python manage.py runserver
```

## Test
```bash
uv run pytest --cov          # uses LOTLINE_TEST_DATABASE_URL only (default: local Postgres)
uv run ruff format --check . && uv run ruff check . && uv run mypy .
```
Tests on append-only tables must use pytest-django's transactional `db` fixture. `TransactionTestCase` flushes with TRUNCATE, which the triggers reject by design.

## Layout
| Path | What |
|---|---|
| `config/` | settings (env-driven), test settings, urls |
| `common/` | UUIDv7 ids, phone normalization, error envelope, append-only migration helper, health |
| `facilities/` | Organization, Facility, **tenancy** (`FacilityOwnedModel`, `tenant_context`, `FacilityScopedAPIView`) |
| `accounts/` | User, UserFacilityRole, Device, JWT auth, permissions, services (use-cases), views |
| `audit/` | Append-only `AuditLog` + `record()` |
| `traceability/domain/` | Pure rules: `normalize_tlc`, `parse_gs1` (no Django imports) |
| `tests/` | pytest suite; test names carry requirement IDs |

## After an API change
Run `make schema` from the repo root and commit `packages/contracts/openapi.yaml` and `src/schema.d.ts`. CI fails if they are stale.
