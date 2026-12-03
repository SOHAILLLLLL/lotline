from __future__ import annotations

from dataclasses import dataclass
from typing import Any

import pytest
from rest_framework.test import APIClient

STRONG_PASSWORD = "dock-door-7-salmon"


def facility_payload(code: str = "SFP1", **overrides: Any) -> dict[str, Any]:
    data = {
        "code": code,
        "legal_name": "South Fork Produce LLC",
        "phone": "(312) 555-0100",
        "street": "100 Market St",
        "city": "Chicago",
        "state": "il",
        "postal_code": "60607",
        "timezone": "America/Chicago",
        "fda_contact_name": "Rosa Diaz",
        "fda_contact_phone": "312-555-0101",
        "fda_contact_email": "rosa@example.com",
    }
    data.update(overrides)
    return data


def signup_payload(email: str = "rosa@example.com", code: str = "SFP1") -> dict[str, Any]:
    return {
        "full_name": "Rosa Diaz",
        "email": email,
        "password": STRONG_PASSWORD,
        "organization_name": "South Fork Produce",
        "facility": facility_payload(code),
    }


def auth_client(access: str) -> APIClient:
    client = APIClient()
    client.credentials(HTTP_AUTHORIZATION=f"Bearer {access}")
    return client


@dataclass
class Tenant:
    """A signed-up facility with an owner client, a registered device and one worker."""

    owner: APIClient
    owner_tokens: dict[str, Any]
    device_id: str
    device_secret: str
    worker_id: str
    worker_phone: str
    worker_pin: str

    def worker_login(self, pin: str | None = None) -> Any:
        return APIClient().post(
            "/api/v1/auth/worker/login",
            {
                "device_id": self.device_id,
                "device_secret": self.device_secret,
                "phone": self.worker_phone,
                "pin": pin or self.worker_pin,
            },
            format="json",
        )

    def worker_client(self) -> APIClient:
        response = self.worker_login()
        assert response.status_code == 200, response.content
        return auth_client(response.json()["access"])


def make_tenant(email: str, code: str, worker_phone: str) -> Tenant:
    response = APIClient().post(
        "/api/v1/auth/owner/signup", signup_payload(email, code), format="json"
    )
    assert response.status_code == 201, response.content
    tokens = response.json()
    owner = auth_client(tokens["access"])
    device = owner.post(
        "/api/v1/auth/device/register",
        {"label": "Dock phone 1", "platform": "android"},
        format="json",
    ).json()
    worker = owner.post(
        "/api/v1/users",
        {"full_name": "Luis Ramos", "role": "dock_worker", "phone": worker_phone, "pin": "4071"},
        format="json",
    ).json()
    return Tenant(
        owner,
        tokens,
        device["device_id"],
        device["device_secret"],
        worker["id"],
        worker_phone,
        "4071",
    )


@pytest.fixture
def tenant(db: None) -> Tenant:
    return make_tenant("rosa@example.com", "SFP1", "312-555-0200")


@pytest.fixture
def other_tenant(db: None) -> Tenant:
    return make_tenant("ana@example.com", "BAY2", "415-555-0300")
