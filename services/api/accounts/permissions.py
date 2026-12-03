from typing import Any, ClassVar

from rest_framework.permissions import BasePermission
from rest_framework.request import Request

from facilities.tenancy import tenant_context

from .models import Role


class _RolePermission(BasePermission):
    roles: ClassVar[frozenset[str]] = frozenset()
    message = "Your role does not allow this action."

    def has_permission(self, request: Request, view: Any) -> bool:
        return tenant_context(request).role in self.roles


class IsOwner(_RolePermission):
    roles = frozenset({Role.OWNER})


class IsOwnerOrManager(_RolePermission):
    roles = frozenset({Role.OWNER, Role.MANAGER})
