"""Single place where tenant scoping is enforced (Law B-7).

* Tenant data models inherit :class:`FacilityOwnedModel`.
* API views over tenant data inherit ``facilities.views_base.FacilityScopedAPIView``, which
  derives the facility from the authenticated token and never from client input.
* ``tests/test_tenancy.py`` asserts every model with a ``facility`` field uses the base class.
Postgres row-level security is the planned second layer (ADR-006).
"""

from __future__ import annotations

import uuid
from dataclasses import dataclass
from typing import TYPE_CHECKING, Any, ClassVar

from django.db import models
from rest_framework.exceptions import NotAuthenticated

from .models import Facility

if TYPE_CHECKING:
    from rest_framework.request import Request

    from accounts.models import Device


class FacilityScopedQuerySet[M: FacilityOwnedModel](models.QuerySet[M]):
    def for_facility(self, facility_id: uuid.UUID) -> FacilityScopedQuerySet[M]:
        return self.filter(facility_id=facility_id)


class FacilityOwnedModel(models.Model):
    facility = models.ForeignKey(Facility, on_delete=models.PROTECT, related_name="+")

    objects: ClassVar[Any] = FacilityScopedQuerySet.as_manager()

    class Meta:
        abstract = True


@dataclass(frozen=True)
class TenantContext:
    facility: Facility
    role: str
    device: Device | None


CONTEXT_ATTR = "_lotline_tenant"


def tenant_context(request: Request) -> TenantContext:
    ctx = getattr(request, CONTEXT_ATTR, None)
    if not isinstance(ctx, TenantContext):
        raise NotAuthenticated()
    return ctx
