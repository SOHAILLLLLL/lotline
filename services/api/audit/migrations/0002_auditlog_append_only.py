"""Law B-1 / ADR-005: the audit log can only be inserted into."""

from django.db import migrations

from common.db import make_append_only


class Migration(migrations.Migration):
    dependencies = [("audit", "0001_initial")]

    operations = [make_append_only("audit_auditlog")]
