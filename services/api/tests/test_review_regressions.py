"""Regression tests for code-review findings on the M0 change (Law E-6)."""

from typing import Any
from unittest import mock

import pytest
from django.contrib.auth.hashers import check_password
from django.db.models import QuerySet
from django.test import RequestFactory, override_settings
from rest_framework.test import APIClient
from rest_framework.throttling import ScopedRateThrottle

from common.net import client_ip

from .conftest import STRONG_PASSWORD, Tenant, signup_payload


def test_pin_with_trailing_newline_is_a_400_not_a_500(tenant: Tenant) -> None:
    response = tenant.owner.post(
        "/api/v1/users",
        {"full_name": "Kim", "role": "dock_worker", "phone": "312-555-0999", "pin": "4071\n"},
        format="json",
    )
    assert response.status_code == 400
    assert "pin" in response.json()["error"]["details"]


@pytest.fixture
def strict_auth_throttle(db: None) -> Any:
    with mock.patch.object(ScopedRateThrottle, "THROTTLE_RATES", {"auth": "2/min"}):
        yield


def _login(xff: str) -> int:
    return (
        APIClient()
        .post(
            "/api/v1/auth/owner/login",
            {"email": "x@example.com", "password": "nope-nope-1"},
            format="json",
            HTTP_X_FORWARDED_FOR=xff,
        )
        .status_code
    )


def test_spoofed_forwarded_for_does_not_bypass_auth_throttle(strict_auth_throttle: None) -> None:
    codes = [_login(f"203.0.113.{i}") for i in range(4)]
    assert codes == [401, 401, 429, 429]


def test_token_refresh_is_throttled(strict_auth_throttle: None) -> None:
    codes = [
        APIClient().post("/api/v1/auth/refresh", {"refresh": "bad"}, format="json").status_code
        for _ in range(3)
    ]
    assert codes == [401, 401, 429]


def test_client_ip_ignores_forwarded_for_without_trusted_proxies() -> None:
    request = RequestFactory().get("/", REMOTE_ADDR="10.0.0.1", HTTP_X_FORWARDED_FOR="1.2.3.4")
    assert client_ip(request) == "10.0.0.1"


def test_client_ip_uses_last_trusted_hop() -> None:
    request = RequestFactory().get(
        "/", REMOTE_ADDR="10.0.0.1", HTTP_X_FORWARDED_FOR="6.6.6.6, 198.51.100.7"
    )
    with override_settings(REST_FRAMEWORK={"NUM_PROXIES": 1}):
        assert client_ip(request) == "198.51.100.7"  # the spoofed first entry is ignored


def test_signup_race_returns_409_not_500(db: None) -> None:
    APIClient().post("/api/v1/auth/owner/signup", signup_payload(), format="json")
    # Simulate a concurrent request that passed the existence check before the insert.
    with mock.patch.object(QuerySet, "exists", return_value=False):
        again = APIClient().post(
            "/api/v1/auth/owner/signup", signup_payload(code="SFP2"), format="json"
        )
    assert again.status_code == 409
    assert again.json()["error"]["code"] == "email_in_use"


def test_create_member_race_returns_409_not_500(tenant: Tenant) -> None:
    with mock.patch.object(QuerySet, "exists", return_value=False):
        dup_phone = tenant.owner.post(
            "/api/v1/users",
            {"full_name": "Dup", "role": "dock_worker", "phone": tenant.worker_phone},
            format="json",
        )
        dup_email = tenant.owner.post(
            "/api/v1/users",
            {
                "full_name": "M",
                "role": "manager",
                "email": "rosa@example.com",
                "password": STRONG_PASSWORD,
            },
            format="json",
        )
    assert dup_phone.json()["error"]["code"] == "phone_in_use"
    assert dup_email.json()["error"]["code"] == "email_in_use"


def test_unknown_phone_still_pays_for_a_pin_check(tenant: Tenant) -> None:
    with mock.patch("accounts.services.check_password", wraps=check_password) as spy:
        response = APIClient().post(
            "/api/v1/auth/worker/login",
            {
                "device_id": tenant.device_id,
                "device_secret": tenant.device_secret,
                "phone": "312-555-0777",
                "pin": "4071",
            },
            format="json",
        )
    assert response.status_code == 401
    spy.assert_called_once()
