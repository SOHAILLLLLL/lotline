"""FR-ADM-01 (sign-up, facility profile) and owner login."""

from typing import Any

import pytest
from rest_framework.test import APIClient

from accounts.models import Role, UserFacilityRole
from audit.models import AuditLog

from .conftest import STRONG_PASSWORD, Tenant, auth_client, signup_payload


def test_FR_ADM_01_signup_creates_owner_facility_and_tokens(db: None) -> None:
    response = APIClient().post("/api/v1/auth/owner/signup", signup_payload(), format="json")
    assert response.status_code == 201
    body = response.json()
    assert body["role"] == Role.OWNER
    membership = UserFacilityRole.objects.get(user_id=body["user_id"])
    assert membership.role == Role.OWNER  # AC2
    facility = membership.facility
    assert (facility.phone, facility.state, facility.code) == ("+13125550100", "IL", "SFP1")
    assert AuditLog.objects.filter(action="owner.signup", facility_id=facility.id).exists()


@pytest.mark.parametrize(
    "missing",
    [
        "legal_name",
        "street",
        "city",
        "state",
        "postal_code",
        "phone",
        "timezone",
        "fda_contact_name",
        "fda_contact_phone",
    ],
)
def test_FR_ADM_01_AC1_required_location_fields(db: None, missing: str) -> None:
    payload = signup_payload()
    del payload["facility"][missing]
    response = APIClient().post("/api/v1/auth/owner/signup", payload, format="json")
    assert response.status_code == 400
    error = response.json()["error"]
    assert error["code"] == "validation_error"
    assert missing in error["details"]["facility"]


@pytest.mark.parametrize(
    ("field", "value"),
    [("timezone", "Mars/Olympus"), ("postal_code", "6060"), ("state", "Illinois"), ("code", "a")],
)
def test_facility_field_validation(db: None, field: str, value: str) -> None:
    payload = signup_payload()
    payload["facility"][field] = value
    response = APIClient().post("/api/v1/auth/owner/signup", payload, format="json")
    assert response.status_code == 400


def test_signup_rejects_weak_password_and_duplicate_email(db: None) -> None:
    weak = signup_payload()
    weak["password"] = "password"
    assert APIClient().post("/api/v1/auth/owner/signup", weak, format="json").status_code == 400
    APIClient().post("/api/v1/auth/owner/signup", signup_payload(), format="json")
    again = APIClient().post("/api/v1/auth/owner/signup", signup_payload(), format="json")
    assert again.status_code == 409
    assert again.json()["error"]["code"] == "email_in_use"


def test_owner_login(tenant: Tenant) -> None:
    ok = APIClient().post(
        "/api/v1/auth/owner/login",
        {"email": "ROSA@example.com", "password": STRONG_PASSWORD},
        format="json",
    )
    assert ok.status_code == 200
    assert ok.json()["facility_id"] == tenant.owner_tokens["facility_id"]
    bad = APIClient().post(
        "/api/v1/auth/owner/login",
        {"email": "rosa@example.com", "password": "wrong-password-1"},
        format="json",
    )
    assert bad.status_code == 401
    assert bad.json()["error"]["code"] == "invalid_credentials"


def test_dock_worker_cannot_use_password_login(tenant: Tenant) -> None:
    response = APIClient().post(
        "/api/v1/auth/owner/login", {"email": "nobody@example.com", "password": "x"}, format="json"
    )
    assert response.status_code == 401


def test_facility_get_and_owner_patch(tenant: Tenant) -> None:
    got = tenant.owner.get("/api/v1/facility").json()
    assert got["legal_name"] == "South Fork Produce LLC"
    patch: dict[str, Any] = {
        "legal_name": "South Fork Produce Co",
        "code": "ZZZ",
        "plan": "multisite",
    }
    updated = tenant.owner.patch("/api/v1/facility", patch, format="json").json()
    assert updated["legal_name"] == "South Fork Produce Co"
    assert (updated["code"], updated["plan"]) == ("SFP1", "starter")  # read-only fields ignored
    assert AuditLog.objects.filter(action="facility.updated").exists()


def test_FR_ADM_04_worker_reads_but_cannot_edit_facility(tenant: Tenant) -> None:
    worker = tenant.worker_client()
    assert worker.get("/api/v1/facility").status_code == 200
    response = worker.patch("/api/v1/facility", {"legal_name": "X"}, format="json")
    assert response.status_code == 403
    assert response.json()["error"]["code"] == "permission_denied"


def test_unauthenticated_requests_rejected(db: None) -> None:
    assert APIClient().get("/api/v1/facility").status_code == 401
    assert auth_client("not-a-jwt").get("/api/v1/facility").status_code == 401


def test_logout_needs_only_the_refresh_token(tenant: Tenant) -> None:
    """Sign-out must work after the access token expired (no renewal = no rotation race)."""
    refresh = tenant.owner_tokens["refresh"]
    out = APIClient().post("/api/v1/auth/logout", {"refresh": refresh}, format="json")
    assert out.status_code == 204
    reused = APIClient().post("/api/v1/auth/refresh", {"refresh": refresh}, format="json")
    assert reused.status_code == 401
    entry = AuditLog.objects.filter(action="auth.logout").get()
    assert str(entry.actor_user_id) == tenant.owner_tokens["user_id"]
    assert str(entry.facility_id) == tenant.owner_tokens["facility_id"]
    # Idempotent: an already-revoked or garbage token is still a 204.
    again = APIClient().post("/api/v1/auth/logout", {"refresh": refresh}, format="json")
    assert again.status_code == 204
    junk = APIClient().post("/api/v1/auth/logout", {"refresh": "junk"}, format="json")
    assert junk.status_code == 204


def test_worker_logout_records_the_device(tenant: Tenant) -> None:
    refresh = tenant.worker_login().json()["refresh"]
    APIClient().post("/api/v1/auth/logout", {"refresh": refresh}, format="json")
    entry = AuditLog.objects.filter(action="auth.logout").get()
    assert str(entry.actor_device_id) == tenant.device_id


def test_refresh_and_logout(tenant: Tenant) -> None:
    refresh = tenant.owner_tokens["refresh"]
    rotated = APIClient().post("/api/v1/auth/refresh", {"refresh": refresh}, format="json")
    assert rotated.status_code == 200
    new_refresh = rotated.json()["refresh"]
    # Rotation blacklists the old refresh token.
    reused = APIClient().post("/api/v1/auth/refresh", {"refresh": refresh}, format="json")
    assert reused.status_code == 401
    out = tenant.owner.post("/api/v1/auth/logout", {"refresh": new_refresh}, format="json")
    assert out.status_code == 204
    after = APIClient().post("/api/v1/auth/refresh", {"refresh": new_refresh}, format="json")
    assert after.status_code == 401
