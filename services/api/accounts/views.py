import uuid
from typing import cast

from django.db.models import QuerySet
from django.shortcuts import get_object_or_404
from drf_spectacular.utils import extend_schema
from rest_framework import mixins, status
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle
from rest_framework.views import APIView
from rest_framework_simplejwt.exceptions import TokenError
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework_simplejwt.views import TokenRefreshView

from audit import service as audit
from facilities.tenancy import tenant_context
from facilities.views_base import FacilityScopedAPIView

from . import services
from .models import Device, User, UserFacilityRole
from .permissions import IsOwnerOrManager
from .serializers import (
    DeviceRegisteredSerializer,
    DeviceRegisterSerializer,
    DeviceSerializer,
    LogoutSerializer,
    MemberCreatedSerializer,
    MemberCreateSerializer,
    MemberSerializer,
    MemberUpdateSerializer,
    OwnerLoginSerializer,
    OwnerSignupSerializer,
    PinResetResultSerializer,
    PinResetSerializer,
    TokenPairSerializer,
    WorkerLoginSerializer,
)


def _user(request: Request) -> User:
    return cast(User, request.user)


class _PublicAuthView(APIView):
    authentication_classes: list[type] = []
    permission_classes = [AllowAny]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "auth"


# Refresh-token rotation, rate-limited like the other public auth endpoints. (A comment, not a
# docstring, so the OpenAPI description stays simplejwt's.)
class ThrottledTokenRefreshView(TokenRefreshView):
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "auth"


class OwnerSignupView(_PublicAuthView):
    """FR-ADM-01: create the owner account, organization and first facility."""

    @extend_schema(request=OwnerSignupSerializer, responses={201: TokenPairSerializer})
    def post(self, request: Request) -> Response:
        serializer = OwnerSignupSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        tokens = services.signup_owner(serializer.validated_data, request)
        return Response(tokens, status=status.HTTP_201_CREATED)


class OwnerLoginView(_PublicAuthView):
    @extend_schema(request=OwnerLoginSerializer, responses={200: TokenPairSerializer})
    def post(self, request: Request) -> Response:
        serializer = OwnerLoginSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data
        tokens = services.login_owner(
            data["email"], data["password"], data.get("facility_id"), request
        )
        return Response(tokens)


class WorkerLoginView(_PublicAuthView):
    """FR-ADM-03: phone + PIN on a registered device, with lockout."""

    @extend_schema(request=WorkerLoginSerializer, responses={200: TokenPairSerializer})
    def post(self, request: Request) -> Response:
        serializer = WorkerLoginSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        d = serializer.validated_data
        tokens = services.login_worker(
            d["device_id"], d["device_secret"], d["phone"], d["pin"], request
        )
        return Response(tokens)


class DeviceRegisterView(APIView):
    """Owner/manager registers the phone they are holding. The secret is returned once."""

    permission_classes = [IsAuthenticated, IsOwnerOrManager]

    @extend_schema(request=DeviceRegisterSerializer, responses={201: DeviceRegisteredSerializer})
    def post(self, request: Request) -> Response:
        serializer = DeviceRegisterSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        d = serializer.validated_data
        result = services.register_device(
            tenant_context(request),
            _user(request),
            d["label"],
            d["platform"],
            d.get("app_version", ""),
            request,
        )
        body = {
            "device_id": result.device.id,
            "short_code": result.device.short_code,
            "device_secret": result.secret,
        }
        return Response(DeviceRegisteredSerializer(body).data, status=status.HTTP_201_CREATED)


class LogoutView(_PublicAuthView):
    """Revoke a refresh token. Needs only the refresh token itself, never an access token:
    holding it is the authority to revoke it, and this keeps sign-out working after the
    access token has expired (otherwise a renewal would rotate the token being revoked)."""

    @extend_schema(request=LogoutSerializer, responses={204: None})
    def post(self, request: Request) -> Response:
        serializer = LogoutSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        try:
            token = RefreshToken(serializer.validated_data["refresh"])
        except TokenError:
            return Response(status=status.HTTP_204_NO_CONTENT)  # already invalid: idempotent
        token.blacklist()
        audit.record(
            "auth.logout",
            request=request,
            actor_user_id=_uuid_claim(token, "user_id"),
            actor_device_id=_uuid_claim(token, "did"),
            facility_id=_uuid_claim(token, "fid"),
        )
        return Response(status=status.HTTP_204_NO_CONTENT)


def _uuid_claim(token: RefreshToken, claim: str) -> uuid.UUID | None:
    value = token.get(claim)
    try:
        return uuid.UUID(str(value)) if value else None
    except ValueError:
        return None


class MemberListCreateView(mixins.ListModelMixin, FacilityScopedAPIView[UserFacilityRole]):
    scoped_model = UserFacilityRole
    permission_classes = [IsAuthenticated, IsOwnerOrManager]
    serializer_class = MemberSerializer

    def get_queryset(self) -> QuerySet[UserFacilityRole]:
        return super().get_queryset().select_related("user").order_by("created_at")

    def get(self, request: Request) -> Response:
        return self.list(request)

    @extend_schema(request=MemberCreateSerializer, responses={201: MemberCreatedSerializer})
    def post(self, request: Request) -> Response:
        serializer = MemberCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        created = services.create_member(
            tenant_context(request), _user(request), serializer.validated_data, request
        )
        data = MemberSerializer(created.membership).data
        data["initial_pin"] = created.initial_pin
        return Response(data, status=status.HTTP_201_CREATED)


class _MemberObjectView(FacilityScopedAPIView[UserFacilityRole]):
    scoped_model = UserFacilityRole
    permission_classes = [IsAuthenticated, IsOwnerOrManager]

    def get_membership(self) -> UserFacilityRole:
        # Another facility's user yields 404, never 403 (no existence leak, Law B-7).
        return get_object_or_404(
            self.get_queryset().select_related("user"), user_id=self.kwargs["user_id"]
        )


class MemberDetailView(_MemberObjectView):
    @extend_schema(request=MemberUpdateSerializer, responses={200: MemberSerializer})
    def patch(self, request: Request, user_id: str) -> Response:
        serializer = MemberUpdateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        membership = services.update_member(
            tenant_context(request),
            _user(request),
            self.get_membership(),
            serializer.validated_data,
            request,
        )
        return Response(MemberSerializer(membership).data)


class MemberResetPinView(_MemberObjectView):
    @extend_schema(request=PinResetSerializer, responses={200: PinResetResultSerializer})
    def post(self, request: Request, user_id: str) -> Response:
        serializer = PinResetSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        generated = services.reset_member_pin(
            tenant_context(request),
            _user(request),
            self.get_membership(),
            serializer.validated_data.get("pin"),
            request,
        )
        return Response({"initial_pin": generated})


class DeviceListView(mixins.ListModelMixin, FacilityScopedAPIView[Device]):
    scoped_model = Device
    permission_classes = [IsAuthenticated, IsOwnerOrManager]
    serializer_class = DeviceSerializer

    def get_queryset(self) -> QuerySet[Device]:
        return super().get_queryset().order_by("created_at")

    def get(self, request: Request) -> Response:
        return self.list(request)


class DeviceRevokeView(FacilityScopedAPIView[Device]):
    scoped_model = Device
    permission_classes = [IsAuthenticated, IsOwnerOrManager]

    @extend_schema(request=None, responses={200: DeviceSerializer})
    def post(self, request: Request, device_id: str) -> Response:
        device = get_object_or_404(self.get_queryset(), id=device_id)
        device = services.revoke_device(tenant_context(request), _user(request), device, request)
        return Response(DeviceSerializer(device).data)
