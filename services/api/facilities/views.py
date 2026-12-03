from typing import cast

from drf_spectacular.utils import extend_schema
from rest_framework.exceptions import PermissionDenied
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.models import Role, User
from audit import service as audit

from .serializers import FacilitySerializer
from .tenancy import tenant_context


class FacilityView(APIView):
    """FR-ADM-01. Everyone in the facility can read it; only the owner can edit."""

    @extend_schema(responses=FacilitySerializer)
    def get(self, request: Request) -> Response:
        return Response(FacilitySerializer(tenant_context(request).facility).data)

    @extend_schema(request=FacilitySerializer, responses=FacilitySerializer)
    def patch(self, request: Request) -> Response:
        ctx = tenant_context(request)
        if ctx.role != Role.OWNER:
            raise PermissionDenied("Only the owner can change the facility profile.")
        serializer = FacilitySerializer(ctx.facility, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        changed = sorted(
            k for k, v in serializer.validated_data.items() if getattr(ctx.facility, k) != v
        )
        facility = serializer.save()
        if changed:
            audit.record(
                "facility.updated",
                request=request,
                actor_user_id=cast(User, request.user).id,
                facility_id=facility.id,
                target_type="facility",
                target_id=facility.id,
                metadata={"fields": changed},
            )
        return Response(FacilitySerializer(facility).data)
