# LotLine developer commands. Run `make help`.
API := services/api
UV := cd $(API) && uv run

.PHONY: help setup db-up api-dev web mobile mobile-bundle test test-api test-ts lint typecheck schema check

help: ## List commands
	@grep -E '^[a-z-]+:.*## ' $(MAKEFILE_LIST) | awk -F':.*## ' '{printf "  %-12s %s\n", $$1, $$2}'

setup: ## Install Python and Node dependencies
	cd $(API) && uv sync
	pnpm install

db-up: ## Start Postgres in Docker
	docker compose up -d db

api-dev: ## Run migrations and the API dev server on :8000
	$(UV) python manage.py migrate
	$(UV) python manage.py runserver 0.0.0.0:8000

test-api: ## Backend tests with coverage gates (needs Postgres)
	$(UV) pytest --cov
	$(UV) coverage report --include="traceability/domain/*,common/*" --fail-under=90

web: ## Run the dashboard on http://localhost:5173 (proxies /api to :8000)
	cd apps/web && pnpm dev

mobile: ## Run the Expo dev server (needs a dev build on a device/emulator)
	cd apps/mobile && pnpm start

mobile-bundle: ## Check the mobile JS bundle compiles (no device needed)
	cd apps/mobile && EXPO_OFFLINE=1 CI=1 npx expo export --platform android --output-dir dist/android

test-ts: ## TypeScript package + mobile app tests
	pnpm -r test

test: test-api test-ts ## All tests

lint: ## Format check + lint everything
	$(UV) ruff format --check .
	$(UV) ruff check .
	pnpm format:check
	pnpm -r lint

typecheck: ## mypy + tsc
	$(UV) mypy .
	pnpm -r typecheck

schema: ## Regenerate OpenAPI + TS types after an API change (commit the result)
	$(UV) python manage.py spectacular --settings config.settings_test \
		--file ../../packages/contracts/openapi.yaml --validate --fail-on-warn
	pnpm --filter @lotline/contracts generate

check: lint typecheck test ## Everything CI runs
	$(UV) python manage.py makemigrations --check --dry-run --settings config.settings_test
	pnpm --filter @lotline/contracts check:generated
