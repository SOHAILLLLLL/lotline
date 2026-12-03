import subprocess
import sys
from pathlib import Path

from rest_framework.test import APIClient

API_DIR = Path(__file__).resolve().parents[1]
COMMITTED_SCHEMA = API_DIR.parents[1] / "packages" / "contracts" / "openapi.yaml"


def test_health_is_public_and_checks_db(db: None) -> None:
    response = APIClient().get("/api/v1/health")
    assert response.status_code == 200
    assert response.json() == {"status": "ok", "database": "ok"}


def test_committed_openapi_schema_is_current(tmp_path: Path) -> None:
    """Contract drift check (M0-09): regenerate with `make schema` when the API changes."""
    out = tmp_path / "openapi.yaml"
    subprocess.run(  # noqa: S603 - fixed argv, no user input
        [
            sys.executable,
            "manage.py",
            "spectacular",
            "--file",
            str(out),
            "--validate",
            "--fail-on-warn",
            "--settings",
            "config.settings_test",
        ],
        cwd=API_DIR,
        check=True,
        capture_output=True,
    )
    assert out.read_text() == COMMITTED_SCHEMA.read_text(), (
        "packages/contracts/openapi.yaml is stale. Run `make schema` and commit the result."
    )
