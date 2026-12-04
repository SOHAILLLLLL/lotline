from typing import Any

from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError as DjangoValidationError
from rest_framework import serializers

from common.phone import InvalidPhoneNumber, normalize_phone
from facilities.serializers import FacilityCreateSerializer

from .models import ASSIGNABLE_ROLE_CHOICES, Device, Platform, Role, UserFacilityRole
from .pins import WeakPinError, validate_pin


def phone_field_value(value: str) -> str:
    try:
        return normalize_phone(value)
    except InvalidPhoneNumber as exc:
        raise serializers.ValidationError(str(exc)) from exc


def pin_field_value(value: str) -> str:
    try:
        validate_pin(value)
    except WeakPinError as exc:
        raise serializers.ValidationError(str(exc)) from exc
    return value


class TokenPairSerializer(serializers.Serializer[dict[str, Any]]):
    access = serializers.CharField()
    refresh = serializers.CharField()
    facility_id = serializers.UUIDField()
    role = serializers.ChoiceField(choices=Role.choices)
    user_id = serializers.UUIDField()
    full_name = serializers.CharField()


class OwnerSignupSerializer(serializers.Serializer[dict[str, Any]]):
    full_name = serializers.CharField(max_length=200)
    email = serializers.EmailField()
    password = serializers.CharField(write_only=True, trim_whitespace=False)
    organization_name = serializers.CharField(max_length=200)
    facility = FacilityCreateSerializer()

    def validate_email(self, value: str) -> str:
        return value.strip().lower()

    def validate(self, attrs: dict[str, Any]) -> dict[str, Any]:
        try:
            validate_password(attrs["password"])
        except DjangoValidationError as exc:
            raise serializers.ValidationError({"password": list(exc.messages)}) from exc
        return attrs


class OwnerLoginSerializer(serializers.Serializer[dict[str, Any]]):
    email = serializers.EmailField()
    password = serializers.CharField(write_only=True, trim_whitespace=False)
    facility_id = serializers.UUIDField(required=False)


class DeviceRegisterSerializer(serializers.Serializer[dict[str, Any]]):
    # DRF stubs type Field.label as str; a field named "label" is valid at runtime.
    label = serializers.CharField(max_length=100)  # type: ignore[assignment]
    platform = serializers.ChoiceField(choices=Platform.choices)
    app_version = serializers.CharField(max_length=32, required=False, allow_blank=True)


class DeviceRegisteredSerializer(serializers.Serializer[dict[str, Any]]):
    device_id = serializers.UUIDField()
    short_code = serializers.CharField()
    device_secret = serializers.CharField(help_text="Shown once. Store in secure storage.")


class WorkerLoginSerializer(serializers.Serializer[dict[str, Any]]):
    device_id = serializers.UUIDField()
    device_secret = serializers.CharField(trim_whitespace=False)
    phone = serializers.CharField()
    pin = serializers.CharField(trim_whitespace=False)

    def validate_phone(self, value: str) -> str:
        return phone_field_value(value)


class LogoutSerializer(serializers.Serializer[dict[str, Any]]):
    refresh = serializers.CharField()


class DeviceSerializer(serializers.ModelSerializer[Device]):
    class Meta:
        model = Device
        fields = [
            "id",
            "short_code",
            "label",
            "platform",
            "app_version",
            "last_seen_at",
            "revoked_at",
            "created_at",
        ]
        read_only_fields = fields


class MemberSerializer(serializers.ModelSerializer[UserFacilityRole]):
    """A facility member (user + role). ``id`` is the user id."""

    id = serializers.UUIDField(source="user.id", read_only=True)
    full_name = serializers.CharField(source="user.full_name", read_only=True)
    # Workers have no email and managers may have no phone: both can be null.
    phone = serializers.CharField(source="user.phone", read_only=True, allow_null=True)
    email = serializers.EmailField(source="user.email", read_only=True, allow_null=True)

    class Meta:
        model = UserFacilityRole
        fields = ["id", "full_name", "phone", "email", "role", "is_active", "created_at"]
        read_only_fields = fields


class MemberCreateSerializer(serializers.Serializer[dict[str, Any]]):
    full_name = serializers.CharField(max_length=200)
    role = serializers.ChoiceField(choices=ASSIGNABLE_ROLE_CHOICES)
    phone = serializers.CharField(required=False)
    pin = serializers.CharField(required=False, trim_whitespace=False)
    email = serializers.EmailField(required=False)
    password = serializers.CharField(required=False, write_only=True, trim_whitespace=False)

    def validate_phone(self, value: str) -> str:
        return phone_field_value(value)

    def validate_pin(self, value: str) -> str:
        return pin_field_value(value)

    def validate(self, attrs: dict[str, Any]) -> dict[str, Any]:
        if attrs["role"] == Role.DOCK_WORKER and not attrs.get("phone"):
            raise serializers.ValidationError({"phone": "Dock workers need a phone number."})
        if attrs["role"] == Role.MANAGER:
            missing = {
                f: "Managers need this to sign in to the dashboard."
                for f in ("email", "password")
                if not attrs.get(f)
            }
            if missing:
                raise serializers.ValidationError(missing)
            try:
                validate_password(attrs["password"])
            except DjangoValidationError as exc:
                raise serializers.ValidationError({"password": list(exc.messages)}) from exc
            attrs["email"] = attrs["email"].strip().lower()
        return attrs


class MemberCreatedSerializer(MemberSerializer):
    initial_pin = serializers.CharField(
        read_only=True, allow_null=True, help_text="Shown once when LotLine generated the PIN."
    )

    class Meta(MemberSerializer.Meta):
        fields = [*MemberSerializer.Meta.fields, "initial_pin"]
        read_only_fields = fields


class MemberUpdateSerializer(serializers.Serializer[dict[str, Any]]):
    role = serializers.ChoiceField(choices=ASSIGNABLE_ROLE_CHOICES, required=False)
    is_active = serializers.BooleanField(required=False)


class PinResetSerializer(serializers.Serializer[dict[str, Any]]):
    pin = serializers.CharField(required=False, trim_whitespace=False)

    def validate_pin(self, value: str) -> str:
        return pin_field_value(value)


class PinResetResultSerializer(serializers.Serializer[dict[str, Any]]):
    initial_pin = serializers.CharField(allow_null=True)
