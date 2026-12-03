"""Organization and Facility. The facility is the tenancy and billing unit (ADR-001)."""

from zoneinfo import ZoneInfo, ZoneInfoNotFoundError

from django.core.exceptions import ValidationError
from django.core.validators import RegexValidator
from django.db import models

from common.ids import uuid7

facility_code_validator = RegexValidator(
    r"^[A-Z0-9]{2,6}$", "Facility code must be 2-6 uppercase letters or digits."
)


def validate_timezone(value: str) -> None:
    try:
        ZoneInfo(value)
    except (ZoneInfoNotFoundError, ValueError) as exc:
        raise ValidationError(f"Unknown IANA timezone: {value}") from exc


class Organization(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid7, editable=False)
    name = models.CharField(max_length=200)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self) -> str:
        return self.name


class Plan(models.TextChoices):
    STARTER = "starter", "Starter"
    GROWTH = "growth", "Growth"
    MULTISITE = "multisite", "Multi-Site"


class Facility(models.Model):
    """One physical warehouse. Fields form the FSMA 204 'location description'."""

    id = models.UUIDField(primary_key=True, default=uuid7, editable=False)
    organization = models.ForeignKey(
        Organization, on_delete=models.PROTECT, related_name="facilities"
    )
    code = models.CharField(max_length=6, validators=[facility_code_validator])
    legal_name = models.CharField(max_length=200)
    phone = models.CharField(max_length=16)
    street = models.CharField(max_length=200)
    city = models.CharField(max_length=100)
    state = models.CharField(max_length=2)
    postal_code = models.CharField(max_length=10)
    country = models.CharField(max_length=2, default="US")
    timezone = models.CharField(max_length=64, validators=[validate_timezone])
    fda_contact_name = models.CharField(max_length=200)
    fda_contact_phone = models.CharField(max_length=16)
    fda_contact_email = models.EmailField(blank=True)
    plan = models.CharField(max_length=16, choices=Plan.choices, default=Plan.STARTER)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name_plural = "facilities"
        constraints = [
            models.UniqueConstraint(
                fields=["organization", "code"], name="facility_code_unique_per_org"
            )
        ]

    def __str__(self) -> str:
        return f"{self.legal_name} ({self.code})"
