from __future__ import annotations

from typing import TYPE_CHECKING, TypedDict

from rest_framework_simplejwt.tokens import RefreshToken

if TYPE_CHECKING:
    from facilities.models import Facility

    from .models import Device, User


class TokenPair(TypedDict):
    access: str
    refresh: str
    facility_id: str
    role: str
    user_id: str
    full_name: str


def issue_tokens(
    user: User, facility: Facility, role: str, device: Device | None = None
) -> TokenPair:
    refresh = RefreshToken.for_user(user)
    refresh["fid"] = str(facility.id)
    refresh["role"] = role
    if device is not None:
        refresh["did"] = str(device.id)
    return {
        "access": str(refresh.access_token),
        "refresh": str(refresh),
        "facility_id": str(facility.id),
        "role": role,
        "user_id": str(user.id),
        "full_name": user.full_name,
    }
