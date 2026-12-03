from django.contrib import admin

from .models import Facility, Organization


@admin.register(Organization)
class OrganizationAdmin(admin.ModelAdmin[Organization]):
    list_display = ["name", "created_at"]
    search_fields = ["name"]


@admin.register(Facility)
class FacilityAdmin(admin.ModelAdmin[Facility]):
    list_display = ["legal_name", "code", "organization", "plan", "timezone", "created_at"]
    list_filter = ["plan"]
    search_fields = ["legal_name", "code"]
