"""Write audit entries. Never log secrets, PINs, tokens or passwords (Law F-1)."""

from __future__ import annotations

import uuid
from typing import TYPE_CHECKING, Any

from common.net import client_ip

from .models import AuditLog

if TYPE_CHECKING:
    from rest_framework.request import Request


def record(
    action: str,
    *,
    request: Request | None = None,
    actor_user_id: uuid.UUID | None = None,
    actor_device_id: uuid.UUID | None = None,
    facility_id: uuid.UUID | None = None,
    target_type: str = "",
    target_id: uuid.UUID | str = "",
    metadata: dict[str, Any] | None = None,
) -> AuditLog:
    return AuditLog.objects.create(
        action=action,
        actor_user_id=actor_user_id,
        actor_device_id=actor_device_id,
        facility_id=facility_id,
        target_type=target_type,
        target_id=str(target_id),
        metadata=metadata or {},
        ip=client_ip(request) if request is not None else None,
    )
