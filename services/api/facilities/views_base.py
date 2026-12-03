"""Base class for every API view over tenant data (Law B-7)."""

from typing import Any, ClassVar

from django.db.models import QuerySet
from rest_framework import generics

from .tenancy import FacilityOwnedModel, tenant_context


class FacilityScopedAPIView[M: FacilityOwnedModel](generics.GenericAPIView[M]):
    """Restricts ``get_queryset`` to the caller's facility, taken from the token."""

    scoped_model: ClassVar[type[Any]]

    def get_queryset(self) -> QuerySet[M]:
        ctx = tenant_context(self.request)
        queryset: QuerySet[M] = self.scoped_model.objects.for_facility(ctx.facility.id)
        return queryset
