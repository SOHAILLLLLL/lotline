from django.urls import path

from . import views

urlpatterns = [
    path("auth/owner/signup", views.OwnerSignupView.as_view(), name="owner-signup"),
    path("auth/owner/login", views.OwnerLoginView.as_view(), name="owner-login"),
    path("auth/device/register", views.DeviceRegisterView.as_view(), name="device-register"),
    path("auth/worker/login", views.WorkerLoginView.as_view(), name="worker-login"),
    path("auth/refresh", views.ThrottledTokenRefreshView.as_view(), name="token-refresh"),
    path("auth/logout", views.LogoutView.as_view(), name="logout"),
    path("users", views.MemberListCreateView.as_view(), name="users"),
    path("users/<uuid:user_id>", views.MemberDetailView.as_view(), name="user-detail"),
    path(
        "users/<uuid:user_id>/reset-pin", views.MemberResetPinView.as_view(), name="user-reset-pin"
    ),
    path("devices", views.DeviceListView.as_view(), name="devices"),
    path("devices/<uuid:device_id>/revoke", views.DeviceRevokeView.as_view(), name="device-revoke"),
]
