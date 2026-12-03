"""Append-only audit log (Law B-10, NFR-SEC-04). IDs are plain UUIDs, not FKs, so the
log never cascades or blocks deletion elsewhere and can't be rewritten via ON DELETE."""

from typing import ClassVar

from django.db import models

from common.ids import uuid7


class AuditLog(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid7, editable=False)
    at = models.DateTimeField(auto_now_add=True, db_index=True)
    actor_user_id = models.UUIDField(null=True, blank=True)
    actor_device_id = models.UUIDField(null=True, blank=True)
    facility_id = models.UUIDField(null=True, blank=True, db_index=True)
    action = models.CharField(max_length=64)
    target_type = models.CharField(max_length=64, blank=True)
    target_id = models.CharField(max_length=64, blank=True)
    metadata = models.JSONField(default=dict, blank=True)
    ip = models.GenericIPAddressField(null=True, blank=True)

    objects: ClassVar[models.Manager["AuditLog"]] = models.Manager()

    class Meta:
        ordering = ["at"]

    def __str__(self) -> str:
        return f"{self.at:%Y-%m-%d %H:%M:%S} {self.action}"
