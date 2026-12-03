"""Users, facility roles and registered devices (FR-ADM-03, FR-ADM-04)."""

from __future__ import annotations

import hashlib
import hmac
import secrets
from typing import Any, ClassVar

from django.contrib.auth.base_user import AbstractBaseUser, BaseUserManager
from django.contrib.auth.hashers import check_password, make_password
from django.contrib.auth.models import PermissionsMixin
from django.db import models
from django.db.models import Q

from common.ids import uuid7
from facilities.tenancy import FacilityOwnedModel

from .pins import validate_pin


class UserManager(BaseUserManager["User"]):
    use_in_migrations = True

    def create_user(self, email: str, password: str | None, full_name: str, **extra: Any) -> User:
        user = self.model(email=self.normalize_email(email), full_name=full_name, **extra)
        user.set_password(password)
        user.save(using=self._db)
        return user

    def create_superuser(
        self, email: str, password: str | None, full_name: str = "Admin", **extra: Any
    ) -> User:
        extra.update(is_staff=True, is_superuser=True)
        return self.create_user(email, password, full_name, **extra)

    def create_worker(self, full_name: str, phone: str, pin: str) -> User:
        user = self.model(full_name=full_name, phone=phone)
        user.set_unusable_password()
        user.set_pin(pin)
        user.save(using=self._db)
        return user


class User(AbstractBaseUser, PermissionsMixin):
    """Owners/managers sign in with email + password; dock workers with phone + PIN."""

    id = models.UUIDField(primary_key=True, default=uuid7, editable=False)
    full_name = models.CharField(max_length=200)
    email = models.EmailField(unique=True, null=True, blank=True)
    phone = models.CharField(max_length=16, unique=True, null=True, blank=True)
    pin_hash = models.CharField(max_length=256, blank=True)
    failed_pin_attempts = models.PositiveSmallIntegerField(default=0)
    pin_locked_until = models.DateTimeField(null=True, blank=True)
    is_active = models.BooleanField(default=True)
    is_staff = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    objects: ClassVar[UserManager] = UserManager()

    USERNAME_FIELD = "email"
    EMAIL_FIELD = "email"
    REQUIRED_FIELDS = ["full_name"]

    class Meta:
        constraints = [
            models.CheckConstraint(
                condition=Q(email__isnull=False) | Q(phone__isnull=False),
                name="user_has_email_or_phone",
            )
        ]

    def __str__(self) -> str:
        return self.full_name

    def set_pin(self, pin: str) -> None:
        validate_pin(pin)
        self.pin_hash = make_password(pin)
        self.failed_pin_attempts = 0
        self.pin_locked_until = None

    def check_pin(self, pin: str) -> bool:
        return bool(self.pin_hash) and check_password(pin, self.pin_hash)


class Role(models.TextChoices):
    OWNER = "owner", "Owner"
    MANAGER = "manager", "Manager"
    DOCK_WORKER = "dock_worker", "Dock worker"


DASHBOARD_ROLES = frozenset({Role.OWNER, Role.MANAGER})
# Roles an owner/manager can grant through the API (the owner role is set at sign-up).
ASSIGNABLE_ROLE_CHOICES = [
    (Role.DOCK_WORKER.value, Role.DOCK_WORKER.label),
    (Role.MANAGER.value, Role.MANAGER.label),
]


class UserFacilityRole(FacilityOwnedModel):
    """Membership of a user in a facility. Deactivation is per facility (FR-ADM-03 AC3)."""

    id = models.UUIDField(primary_key=True, default=uuid7, editable=False)
    user = models.ForeignKey(User, on_delete=models.PROTECT, related_name="memberships")
    role = models.CharField(max_length=16, choices=Role.choices)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(fields=["user", "facility"], name="one_role_per_facility")
        ]


SHORT_CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"  # no I, O, 0, 1


def generate_short_code(length: int = 3) -> str:
    return "".join(secrets.choice(SHORT_CODE_ALPHABET) for _ in range(length))


def hash_device_secret(secret: str) -> str:
    # The secret is 256 bits of randomness, so a fast hash is sufficient.
    return hashlib.sha256(secret.encode()).hexdigest()


class Platform(models.TextChoices):
    IOS = "ios", "iOS"
    ANDROID = "android", "Android"
    OTHER = "other", "Other"


class Device(FacilityOwnedModel):
    """A registered phone. Worker tokens are bound to a device (Law F-2)."""

    id = models.UUIDField(primary_key=True, default=uuid7, editable=False)
    short_code = models.CharField(max_length=3)
    label = models.CharField(max_length=100)
    platform = models.CharField(max_length=16, choices=Platform.choices)
    app_version = models.CharField(max_length=32, blank=True)
    secret_hash = models.CharField(max_length=64)
    registered_by = models.ForeignKey(User, on_delete=models.PROTECT, related_name="+")
    last_seen_at = models.DateTimeField(null=True, blank=True)
    revoked_at = models.DateTimeField(null=True, blank=True)
    revoked_by = models.ForeignKey(
        User, on_delete=models.PROTECT, related_name="+", null=True, blank=True
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["facility", "short_code"], name="device_short_code_unique_per_facility"
            )
        ]

    def __str__(self) -> str:
        return f"{self.label} ({self.short_code})"

    @property
    def is_revoked(self) -> bool:
        return self.revoked_at is not None

    def check_secret(self, secret: str) -> bool:
        return hmac.compare_digest(self.secret_hash, hash_device_secret(secret))
