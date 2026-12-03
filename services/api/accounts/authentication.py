"""JWT authentication that also resolves and re-validates the tenant on every request.

Token claims: ``fid`` (facility), optional ``did`` (device), ``role`` (informational only;
the role is always re-read from the database so changes apply immediately).
"""

from __future__ import annotations

from typing import Any

from rest_framework.exceptions import AuthenticationFailed
from rest_framework.request import Request
from rest_framework_simplejwt.authentication import JWTAuthentication

from facilities.tenancy import CONTEXT_ATTR, TenantContext

from .models import Device, Role, UserFacilityRole


class LotLineJWTAuthentication(JWTAuthentication):
    def authenticate(self, request: Request) -> tuple[Any, Any] | None:
        result = super().authenticate(request)
        if result is None:
            return None
        user, token = result

        facility_id = token.get("fid")
        if not facility_id:
            raise AuthenticationFailed("Token is not bound to a facility.", code="token_invalid")

        membership = (
            UserFacilityRole.objects.select_related("facility")
            .filter(user_id=user.pk, facility_id=facility_id, is_active=True)
            .first()
        )
        if membership is None:
            raise AuthenticationFailed("Access to this facility was removed.", code="no_access")

        device: Device | None = None
        device_id = token.get("did")
        if device_id:
            device = Device.objects.filter(id=device_id, facility_id=facility_id).first()
            if device is None or device.is_revoked:
                raise AuthenticationFailed("This device was revoked.", code="device_revoked")
        elif membership.role == Role.DOCK_WORKER:
            raise AuthenticationFailed(
                "Dock workers must sign in on a registered device.", code="device_required"
            )

        setattr(
            request,
            CONTEXT_ATTR,
            TenantContext(facility=membership.facility, role=membership.role, device=device),
        )
        return user, token
