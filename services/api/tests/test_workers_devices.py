"""FR-ADM-03 (workers, PIN, devices) and FR-ADM-04 (roles)."""

from datetime import timedelta

import pytest
from django.utils import timezone
from rest_framework.test import APIClient

from accounts.models import User
from audit.models import AuditLog

from .conftest import STRONG_PASSWORD, Tenant


def test_FR_ADM_03_worker_logs_in_on_registered_device(tenant: Tenant) -> None:
    response = tenant.worker_login()
    assert response.status_code == 200
    assert response.json()["role"] == "dock_worker"
    user = User.objects.get(id=tenant.worker_id)
    assert user.pin_hash
    assert "4071" not in user.pin_hash
    assert not user.has_usable_password()


def test_wrong_device_secret_rejected(tenant: Tenant) -> None:
    response = APIClient().post(
        "/api/v1/auth/worker/login",
        {
            "device_id": tenant.device_id,
            "device_secret": "guess",
            "phone": tenant.worker_phone,
            "pin": tenant.worker_pin,
        },
        format="json",
    )
    assert response.status_code == 401
    assert response.json()["error"]["code"] == "device_not_registered"


def test_FR_ADM_03_AC2_lockout_after_five_wrong_pins(tenant: Tenant) -> None:
    for _ in range(5):
        assert tenant.worker_login(pin="9999").status_code == 401
    locked = tenant.worker_login()  # even the correct PIN is refused while locked
    assert locked.status_code == 403
    assert locked.json()["error"]["code"] == "pin_locked"
    assert 0 < locked.json()["error"]["details"]["retry_after_seconds"] <= 301
    assert AuditLog.objects.filter(action="auth.pin_lockout").count() == 1

    User.objects.filter(id=tenant.worker_id).update(
        pin_locked_until=timezone.now() - timedelta(seconds=1)
    )
    assert tenant.worker_login().status_code == 200  # lock expired after 5 minutes


def test_FR_ADM_03_AC3_deactivated_worker_loses_access(tenant: Tenant) -> None:
    worker = tenant.worker_client()
    response = tenant.owner.patch(
        f"/api/v1/users/{tenant.worker_id}", {"is_active": False}, format="json"
    )
    assert response.status_code == 200
    assert worker.get("/api/v1/facility").status_code == 401  # existing token stops working
    assert tenant.worker_login().status_code == 401
    assert User.objects.filter(id=tenant.worker_id).exists()  # identity kept for attribution


def test_FR_ADM_04_AC1_worker_cannot_manage(tenant: Tenant) -> None:
    worker = tenant.worker_client()
    for method, url in [
        ("get", "/api/v1/users"),
        ("post", "/api/v1/users"),
        ("get", "/api/v1/devices"),
        ("post", "/api/v1/auth/device/register"),
    ]:
        response = getattr(worker, method)(url, {}, format="json")
        assert response.status_code == 403, url


def test_worker_token_requires_device(tenant: Tenant) -> None:
    """A dock worker token without a device claim is refused (Law F-2)."""
    from rest_framework_simplejwt.tokens import RefreshToken

    refresh = RefreshToken.for_user(User.objects.get(id=tenant.worker_id))
    refresh["fid"] = tenant.owner_tokens["facility_id"]
    client = APIClient()
    client.credentials(HTTP_AUTHORIZATION=f"Bearer {refresh.access_token}")
    response = client.get("/api/v1/facility")
    assert response.status_code == 401
    assert response.json()["error"]["code"] == "device_required"


def test_revoked_device_blocks_tokens_and_login(tenant: Tenant) -> None:
    worker = tenant.worker_client()
    revoked = tenant.owner.post(f"/api/v1/devices/{tenant.device_id}/revoke")
    assert revoked.status_code == 200
    assert revoked.json()["revoked_at"]
    assert worker.get("/api/v1/facility").json()["error"]["code"] == "device_revoked"
    assert tenant.worker_login().status_code == 401


def test_member_contact_fields_can_be_null(tenant: Tenant) -> None:
    """The OpenAPI contract marks these nullable; the payload must match it."""
    members = {m["full_name"]: m for m in tenant.owner.get("/api/v1/users").json()}
    assert members["Luis Ramos"]["email"] is None
    assert members["Rosa Diaz"]["phone"] is None


def test_device_list_hides_secret(tenant: Tenant) -> None:
    devices = tenant.owner.get("/api/v1/devices").json()
    assert devices[0]["short_code"]
    assert "secret" not in str(devices[0]).lower()


def test_generated_pin_is_returned_once(tenant: Tenant) -> None:
    created = tenant.owner.post(
        "/api/v1/users",
        {"full_name": "Kim", "role": "dock_worker", "phone": "312-555-0999"},
        format="json",
    )
    assert created.status_code == 201
    pin = created.json()["initial_pin"]
    assert pin
    assert len(pin) == 6
    listed = tenant.owner.get("/api/v1/users").json()
    assert all("initial_pin" not in member for member in listed)


def test_reset_pin_clears_lockout(tenant: Tenant) -> None:
    for _ in range(5):
        tenant.worker_login(pin="9999")
    response = tenant.owner.post(
        f"/api/v1/users/{tenant.worker_id}/reset-pin", {"pin": "5820"}, format="json"
    )
    assert response.status_code == 200
    assert response.json()["initial_pin"] is None
    assert tenant.worker_login(pin="5820").status_code == 200


def test_duplicate_phone_rejected(tenant: Tenant) -> None:
    response = tenant.owner.post(
        "/api/v1/users",
        {"full_name": "Dup", "role": "dock_worker", "phone": tenant.worker_phone},
        format="json",
    )
    assert response.status_code == 409


def test_manager_rules(tenant: Tenant) -> None:
    missing = tenant.owner.post(
        "/api/v1/users", {"full_name": "Dana", "role": "manager"}, format="json"
    )
    assert missing.status_code == 400
    created = tenant.owner.post(
        "/api/v1/users",
        {
            "full_name": "Dana",
            "role": "manager",
            "email": "dana@example.com",
            "password": STRONG_PASSWORD,
        },
        format="json",
    )
    assert created.status_code == 201

    login = APIClient().post(
        "/api/v1/auth/owner/login",
        {"email": "dana@example.com", "password": STRONG_PASSWORD},
        format="json",
    )
    assert login.json()["role"] == "manager"
    manager = APIClient()
    manager.credentials(HTTP_AUTHORIZATION=f"Bearer {login.json()['access']}")

    # FR-ADM-04 AC2: managers manage dock workers but not managers/owners or the facility.
    assert manager.get("/api/v1/users").status_code == 200
    another = manager.post(
        "/api/v1/users",
        {
            "full_name": "M2",
            "role": "manager",
            "email": "m2@example.com",
            "password": STRONG_PASSWORD,
        },
        format="json",
    )
    assert another.status_code == 403
    owner_id = tenant.owner_tokens["user_id"]
    assert (
        manager.patch(f"/api/v1/users/{owner_id}", {"is_active": False}, format="json").status_code
        == 403
    )
    assert manager.patch("/api/v1/facility", {"legal_name": "X"}, format="json").status_code == 403
    assert (
        manager.patch(
            f"/api/v1/users/{tenant.worker_id}", {"is_active": False}, format="json"
        ).status_code
        == 200
    )


@pytest.mark.parametrize("payload", [{"is_active": False}, {"role": "manager"}])
def test_owner_cannot_change_own_access(tenant: Tenant, payload: dict[str, object]) -> None:
    owner_id = tenant.owner_tokens["user_id"]
    response = tenant.owner.patch(f"/api/v1/users/{owner_id}", payload, format="json")
    assert response.status_code == 403


def test_worker_without_email_cannot_become_manager(tenant: Tenant) -> None:
    response = tenant.owner.patch(
        f"/api/v1/users/{tenant.worker_id}", {"role": "manager"}, format="json"
    )
    assert response.status_code == 400
    assert response.json()["error"]["code"] == "email_required"
