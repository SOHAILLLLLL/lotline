"""Account use-cases. Views stay thin; transactions, rules and audit live here (Law D-4)."""

from __future__ import annotations

import secrets
import uuid
from dataclasses import dataclass
from datetime import datetime, timedelta
from typing import TYPE_CHECKING, Any

from django.contrib.auth import authenticate
from django.contrib.auth.hashers import check_password, make_password
from django.db import IntegrityError, transaction
from django.utils import timezone
from rest_framework import status

from audit import service as audit
from common.errors import LotLineAPIException
from facilities.models import Facility, Organization
from facilities.tenancy import TenantContext

from .models import (
    DASHBOARD_ROLES,
    Device,
    Role,
    User,
    UserFacilityRole,
    generate_short_code,
    hash_device_secret,
)
from .pins import LOCKOUT_MINUTES, MAX_FAILED_ATTEMPTS, generate_pin
from .tokens import TokenPair, issue_tokens

if TYPE_CHECKING:
    from rest_framework.request import Request


def _conflict(field: str) -> LotLineAPIException:
    return LotLineAPIException(
        f"This {field} is already in use.", f"{field}_in_use", status.HTTP_409_CONFLICT
    )


def _unique_violation_field(error: IntegrityError) -> str | None:
    """Map a users-table unique violation to the field name, else None."""
    text = str(error)
    for field in ("email", "phone"):
        if f"accounts_user_{field}_key" in text:
            return field
    return None


# Hash compared against when the user doesn't exist, so a missing user costs the same time
# as a wrong PIN (no phone-number enumeration by timing).
_DUMMY_PIN_HASH = make_password("dummy-pin-for-constant-time")


def _invalid_credentials() -> LotLineAPIException:
    # One generic message so attackers can't tell which part was wrong.
    return LotLineAPIException(
        "Sign-in details are incorrect.", "invalid_credentials", status.HTTP_401_UNAUTHORIZED
    )


# ---------------------------------------------------------------- owner sign-up / login


@transaction.atomic
def signup_owner(data: dict[str, Any], request: Request | None = None) -> TokenPair:
    if User.objects.filter(email=data["email"]).exists():
        raise _conflict("email")
    try:
        with transaction.atomic():  # savepoint: a concurrent sign-up can still win the race
            user = User.objects.create_user(data["email"], data["password"], data["full_name"])
    except IntegrityError as exc:
        raise _conflict("email") from exc
    organization = Organization.objects.create(name=data["organization_name"])
    facility = Facility.objects.create(organization=organization, **data["facility"])
    UserFacilityRole.objects.create(user=user, facility=facility, role=Role.OWNER)
    audit.record(
        "owner.signup",
        request=request,
        actor_user_id=user.id,
        facility_id=facility.id,
        target_type="facility",
        target_id=facility.id,
    )
    return issue_tokens(user, facility, Role.OWNER)


def login_owner(
    email: str, password: str, facility_id: uuid.UUID | None, request: Request | None = None
) -> TokenPair:
    user = authenticate(email=email.strip().lower(), password=password)
    if not isinstance(user, User):
        audit.record("auth.owner_login_failed", request=request, metadata={"reason": "password"})
        raise _invalid_credentials()

    memberships = UserFacilityRole.objects.select_related("facility").filter(
        user=user, is_active=True, role__in=DASHBOARD_ROLES
    )
    if facility_id is not None:
        memberships = memberships.filter(facility_id=facility_id)
    found = list(memberships)
    if not found:
        audit.record(
            "auth.owner_login_failed",
            request=request,
            actor_user_id=user.id,
            metadata={"reason": "no_dashboard_access"},
        )
        raise _invalid_credentials()
    if len(found) > 1:
        raise LotLineAPIException(
            "Choose which facility to open.",
            "facility_required",
            status.HTTP_400_BAD_REQUEST,
            details={
                "facilities": [
                    {"id": str(m.facility_id), "name": m.facility.legal_name} for m in found
                ]
            },
        )
    membership = found[0]
    audit.record(
        "auth.owner_login",
        request=request,
        actor_user_id=user.id,
        facility_id=membership.facility_id,
    )
    return issue_tokens(user, membership.facility, membership.role)


# ---------------------------------------------------------------- devices


@dataclass(frozen=True)
class RegisteredDevice:
    device: Device
    secret: str


def register_device(
    ctx: TenantContext,
    actor: User,
    label: str,
    platform: str,
    app_version: str,
    request: Request | None = None,
) -> RegisteredDevice:
    secret = secrets.token_urlsafe(32)
    for _ in range(20):
        try:
            with transaction.atomic():
                device = Device.objects.create(
                    facility=ctx.facility,
                    short_code=generate_short_code(),
                    label=label,
                    platform=platform,
                    app_version=app_version,
                    secret_hash=hash_device_secret(secret),
                    registered_by=actor,
                )
        except IntegrityError:
            continue  # short_code collision; try another
        audit.record(
            "device.registered",
            request=request,
            actor_user_id=actor.id,
            facility_id=ctx.facility.id,
            target_type="device",
            target_id=device.id,
        )
        return RegisteredDevice(device=device, secret=secret)
    raise LotLineAPIException(  # pragma: no cover - 32^3 codes per facility
        "Could not allocate a device code.",
        "device_code_exhausted",
        status.HTTP_503_SERVICE_UNAVAILABLE,
    )


def revoke_device(
    ctx: TenantContext, actor: User, device: Device, request: Request | None = None
) -> Device:
    if device.revoked_at is None:
        device.revoked_at = timezone.now()
        device.revoked_by = actor
        device.save(update_fields=["revoked_at", "revoked_by"])
        audit.record(
            "device.revoked",
            request=request,
            actor_user_id=actor.id,
            facility_id=ctx.facility.id,
            target_type="device",
            target_id=device.id,
        )
    return device


# ---------------------------------------------------------------- worker PIN login


def _register_failed_pin(user: User, now: datetime) -> None:
    user.failed_pin_attempts += 1
    if user.failed_pin_attempts >= MAX_FAILED_ATTEMPTS:
        user.pin_locked_until = now + timedelta(minutes=LOCKOUT_MINUTES)
        user.failed_pin_attempts = 0
    user.save(update_fields=["failed_pin_attempts", "pin_locked_until"])


def login_worker(
    device_id: uuid.UUID,
    device_secret: str,
    phone: str,
    pin: str,
    request: Request | None = None,
) -> TokenPair:
    now = timezone.now()
    device = Device.objects.select_related("facility").filter(id=device_id).first()
    if device is None or device.is_revoked or not device.check_secret(device_secret):
        audit.record(
            "auth.worker_login_failed",
            request=request,
            actor_device_id=device_id,
            metadata={"reason": "device"},
        )
        raise LotLineAPIException(
            "This phone is not registered with LotLine. Ask your manager to set it up.",
            "device_not_registered",
            status.HTTP_401_UNAUTHORIZED,
        )

    with transaction.atomic():
        membership = (
            UserFacilityRole.objects.select_related("user")
            .select_for_update(of=("user",))
            .filter(
                facility=device.facility, user__phone=phone, is_active=True, user__is_active=True
            )
            .first()
        )
        if membership is None:
            check_password(pin, _DUMMY_PIN_HASH)  # same cost as a real PIN check
            audit.record(
                "auth.worker_login_failed",
                request=request,
                actor_device_id=device.id,
                facility_id=device.facility_id,
                metadata={"reason": "unknown_user"},
            )
            raise _invalid_credentials()
        user = membership.user

        if user.pin_locked_until is not None and user.pin_locked_until > now:
            retry_after = int((user.pin_locked_until - now).total_seconds()) + 1
            raise LotLineAPIException(
                "Too many wrong PINs. Try again in a few minutes.",
                "pin_locked",
                status.HTTP_403_FORBIDDEN,
                details={"retry_after_seconds": retry_after},
            )

        if not user.check_pin(pin):
            _register_failed_pin(user, now)
            locked = user.pin_locked_until is not None and user.pin_locked_until > now
            audit.record(
                "auth.pin_lockout" if locked else "auth.worker_login_failed",
                request=request,
                actor_user_id=user.id,
                actor_device_id=device.id,
                facility_id=device.facility_id,
                metadata={"reason": "pin"},
            )
            failure = _invalid_credentials()
        else:
            failure = None
            if user.failed_pin_attempts or user.pin_locked_until:
                user.failed_pin_attempts = 0
                user.pin_locked_until = None
                user.save(update_fields=["failed_pin_attempts", "pin_locked_until"])
            device.last_seen_at = now
            device.save(update_fields=["last_seen_at"])
            audit.record(
                "auth.worker_login",
                request=request,
                actor_user_id=user.id,
                actor_device_id=device.id,
                facility_id=device.facility_id,
            )

    # Raise outside the atomic block so the failed-attempt counter is committed.
    if failure is not None:
        raise failure
    return issue_tokens(user, device.facility, membership.role, device=device)


# ---------------------------------------------------------------- members


@dataclass(frozen=True)
class CreatedMember:
    membership: UserFacilityRole
    initial_pin: str | None


def _ensure_can_manage(ctx: TenantContext, target_role: str) -> None:
    if target_role == Role.OWNER or (target_role == Role.MANAGER and ctx.role != Role.OWNER):
        raise LotLineAPIException(
            "Only the owner can manage managers, and the owner role can't be changed here.",
            "permission_denied",
            status.HTTP_403_FORBIDDEN,
        )


@transaction.atomic
def create_member(
    ctx: TenantContext, actor: User, data: dict[str, Any], request: Request | None = None
) -> CreatedMember:
    role = data["role"]
    _ensure_can_manage(ctx, role)
    phone = data.get("phone")
    email = data.get("email")
    if phone and User.objects.filter(phone=phone).exists():
        raise _conflict("phone")
    if email and User.objects.filter(email=email).exists():
        raise _conflict("email")

    initial_pin: str | None = None
    try:
        with transaction.atomic():  # savepoint: a concurrent request can still win the race
            if role == Role.DOCK_WORKER:
                pin = data.get("pin")
                if pin is None:
                    pin = initial_pin = generate_pin()
                user = User.objects.create_worker(data["full_name"], phone or "", pin)
            else:
                user = User.objects.create_user(
                    email or "", data["password"], data["full_name"], phone=phone
                )
    except IntegrityError as exc:
        field = _unique_violation_field(exc)
        if field is None:
            raise
        raise _conflict(field) from exc
    membership = UserFacilityRole.objects.create(user=user, facility=ctx.facility, role=role)
    audit.record(
        "member.created",
        request=request,
        actor_user_id=actor.id,
        facility_id=ctx.facility.id,
        target_type="user",
        target_id=user.id,
        metadata={"role": role},
    )
    return CreatedMember(membership=membership, initial_pin=initial_pin)


@transaction.atomic
def update_member(
    ctx: TenantContext,
    actor: User,
    membership: UserFacilityRole,
    data: dict[str, Any],
    request: Request | None = None,
) -> UserFacilityRole:
    if membership.user_id == actor.id:
        raise LotLineAPIException(
            "You can't change your own access.", "permission_denied", status.HTTP_403_FORBIDDEN
        )
    _ensure_can_manage(ctx, membership.role)
    changes: dict[str, Any] = {}
    if "role" in data and data["role"] != membership.role:
        _ensure_can_manage(ctx, data["role"])
        if data["role"] == Role.MANAGER and not membership.user.email:
            raise LotLineAPIException(
                "This person needs an email and password before becoming a manager.",
                "email_required",
                status.HTTP_400_BAD_REQUEST,
            )
        changes["role"] = [membership.role, data["role"]]
        membership.role = data["role"]
    if "is_active" in data and data["is_active"] != membership.is_active:
        changes["is_active"] = [membership.is_active, data["is_active"]]
        membership.is_active = data["is_active"]
    if changes:
        membership.save(update_fields=["role", "is_active"])
        audit.record(
            "member.updated",
            request=request,
            actor_user_id=actor.id,
            facility_id=ctx.facility.id,
            target_type="user",
            target_id=membership.user_id,
            metadata=changes,
        )
    return membership


@transaction.atomic
def reset_member_pin(
    ctx: TenantContext,
    actor: User,
    membership: UserFacilityRole,
    pin: str | None,
    request: Request | None = None,
) -> str | None:
    if membership.role != Role.DOCK_WORKER:
        raise LotLineAPIException(
            "Only dock workers use PINs.", "not_a_dock_worker", status.HTTP_400_BAD_REQUEST
        )
    generated = None
    if pin is None:
        pin = generated = generate_pin()
    user = membership.user
    user.set_pin(pin)
    user.save(update_fields=["pin_hash", "failed_pin_attempts", "pin_locked_until"])
    audit.record(
        "member.pin_reset",
        request=request,
        actor_user_id=actor.id,
        facility_id=ctx.facility.id,
        target_type="user",
        target_id=user.id,
    )
    return generated
