import re
from typing import Any

from rest_framework import serializers

from common.phone import InvalidPhoneNumber, normalize_phone

from .models import Facility

_US_STATE = re.compile(r"^[A-Z]{2}$")
_US_ZIP = re.compile(r"^\d{5}(-\d{4})?$")


def _phone(value: str) -> str:
    try:
        return normalize_phone(value)
    except InvalidPhoneNumber as exc:
        raise serializers.ValidationError(str(exc)) from exc


class FacilitySerializer(serializers.ModelSerializer[Facility]):
    """Facility profile. ``code`` is fixed after creation (it is embedded in Auto-TLCs)."""

    class Meta:
        model = Facility
        fields = [
            "id",
            "code",
            "legal_name",
            "phone",
            "street",
            "city",
            "state",
            "postal_code",
            "country",
            "timezone",
            "fda_contact_name",
            "fda_contact_phone",
            "fda_contact_email",
            "plan",
            "created_at",
        ]
        read_only_fields = ["id", "code", "plan", "created_at"]

    def validate_phone(self, value: str) -> str:
        return _phone(value)

    def validate_fda_contact_phone(self, value: str) -> str:
        return _phone(value)

    def validate_state(self, value: str) -> str:
        return value.strip().upper()

    def validate_country(self, value: str) -> str:
        return value.strip().upper()

    def validate(self, attrs: dict[str, Any]) -> dict[str, Any]:
        country = attrs.get("country", getattr(self.instance, "country", "US"))
        if country == "US":
            state = attrs.get("state", getattr(self.instance, "state", ""))
            postal = attrs.get("postal_code", getattr(self.instance, "postal_code", ""))
            errors: dict[str, str] = {}
            if not _US_STATE.match(state):
                errors["state"] = "Use the 2-letter state code, e.g. IL."
            if not _US_ZIP.match(postal):
                errors["postal_code"] = "Use a 5-digit ZIP or ZIP+4."
            if errors:
                raise serializers.ValidationError(errors)
        return attrs


class FacilityCreateSerializer(FacilitySerializer):
    class Meta(FacilitySerializer.Meta):
        read_only_fields = ["id", "plan", "created_at"]

    def validate_code(self, value: str) -> str:
        return value.strip().upper()
