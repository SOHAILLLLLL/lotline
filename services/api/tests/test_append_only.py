"""Law B-1 / ADR-005: append-only tables reject UPDATE, DELETE and TRUNCATE in the DB itself,
even when the ORM is bypassed."""

import pytest
from django.db import DatabaseError, connection, transaction

from audit import service as audit
from audit.models import AuditLog


@pytest.mark.parametrize(
    "sql",
    [
        "UPDATE audit_auditlog SET action = 'tampered'",
        "DELETE FROM audit_auditlog",
        "TRUNCATE audit_auditlog",
    ],
)
def test_audit_log_mutation_is_rejected(db: None, sql: str) -> None:
    entry = audit.record("test.event", metadata={"k": "v"})
    with (
        pytest.raises(DatabaseError, match="append-only"),
        transaction.atomic(),
        connection.cursor() as cursor,
    ):
        cursor.execute(sql)
    assert AuditLog.objects.get(id=entry.id).action == "test.event"


def test_orm_delete_is_rejected(db: None) -> None:
    entry = audit.record("test.event")
    with pytest.raises(DatabaseError), transaction.atomic():
        AuditLog.objects.filter(id=entry.id).delete()
