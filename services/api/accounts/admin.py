from django.contrib import admin

from .models import Device, User, UserFacilityRole


@admin.register(User)
class UserAdmin(admin.ModelAdmin[User]):
    list_display = ["full_name", "email", "phone", "is_active", "is_staff", "created_at"]
    search_fields = ["full_name", "email", "phone"]
    exclude = ["password", "pin_hash"]
    readonly_fields = ["failed_pin_attempts", "pin_locked_until", "last_login", "created_at"]


@admin.register(UserFacilityRole)
class UserFacilityRoleAdmin(admin.ModelAdmin[UserFacilityRole]):
    list_display = ["user", "facility", "role", "is_active"]
    list_filter = ["role", "is_active"]


@admin.register(Device)
class DeviceAdmin(admin.ModelAdmin[Device]):
    list_display = ["label", "short_code", "facility", "platform", "last_seen_at", "revoked_at"]
    exclude = ["secret_hash"]
