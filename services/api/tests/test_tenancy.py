"""Law B-7 / NFR-SEC-02: facility A can never see or touch facility B's data."""

from django.apps import apps

from accounts.models import Device, UserFacilityRole
from facilities.tenancy import FacilityOwnedModel

from .conftest import Tenant


def test_every_model_with_a_facility_field_is_facility_owned() -> None:
    offenders = [
        model.__name__
        for model in apps.get_models()
        if any(f.name == "facility" for f in model._meta.get_fields())
        and not issubclass(model, FacilityOwnedModel)
    ]
    assert offenders == []


def test_lists_only_show_own_facility(tenant: Tenant, other_tenant: Tenant) -> None:
    users = tenant.owner.get("/api/v1/users").json()
    assert {u["id"] for u in users} == {tenant.owner_tokens["user_id"], tenant.worker_id}
    devices = tenant.owner.get("/api/v1/devices").json()
    assert [d["id"] for d in devices] == [tenant.device_id]


def test_cross_tenant_object_access_is_404(tenant: Tenant, other_tenant: Tenant) -> None:
    attempts = [
        tenant.owner.patch(
            f"/api/v1/users/{other_tenant.worker_id}", {"is_active": False}, format="json"
        ),
        tenant.owner.post(f"/api/v1/users/{other_tenant.worker_id}/reset-pin", {}, format="json"),
        tenant.owner.post(f"/api/v1/devices/{other_tenant.device_id}/revoke"),
    ]
    assert [r.status_code for r in attempts] == [404, 404, 404]
    assert UserFacilityRole.objects.get(user_id=other_tenant.worker_id).is_active
    assert Device.objects.get(id=other_tenant.device_id).revoked_at is None


def test_worker_cannot_log_in_on_another_facilitys_device(
    tenant: Tenant, other_tenant: Tenant
) -> None:
    from rest_framework.test import APIClient

    response = APIClient().post(
        "/api/v1/auth/worker/login",
        {
            "device_id": other_tenant.device_id,
            "device_secret": other_tenant.device_secret,
            "phone": tenant.worker_phone,
            "pin": tenant.worker_pin,
        },
        format="json",
    )
    assert response.status_code == 401


def test_facility_id_in_body_is_ignored(tenant: Tenant, other_tenant: Tenant) -> None:
    other_fid = other_tenant.owner_tokens["facility_id"]
    response = tenant.owner.patch(
        "/api/v1/facility", {"id": other_fid, "legal_name": "Mine"}, format="json"
    )
    assert response.json()["id"] == tenant.owner_tokens["facility_id"]
    assert other_tenant.owner.get("/api/v1/facility").json()["legal_name"] != "Mine"
