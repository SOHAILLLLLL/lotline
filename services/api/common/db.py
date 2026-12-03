"""Database-level enforcement helpers (Law B-1, ADR-005)."""

from django.db import migrations

FORBID_MUTATION_FUNCTION = """
CREATE OR REPLACE FUNCTION lotline_forbid_mutation() RETURNS trigger AS $$
BEGIN
    RAISE EXCEPTION 'LotLine: % on append-only table % is forbidden (Law B-1)',
        TG_OP, TG_TABLE_NAME
        USING ERRCODE = 'restrict_violation';
END;
$$ LANGUAGE plpgsql;
"""


def make_append_only(table: str) -> migrations.RunSQL:
    """Migration operation: reject UPDATE, DELETE and TRUNCATE on ``table``.

    Tests that touch append-only tables must use transactional tests (pytest-django's ``db``
    fixture). ``TransactionTestCase`` flushes with TRUNCATE and will fail by design.
    """
    return migrations.RunSQL(
        sql=[
            FORBID_MUTATION_FUNCTION,
            f'CREATE TRIGGER "{table}_no_update_delete" BEFORE UPDATE OR DELETE ON "{table}" '
            "FOR EACH ROW EXECUTE FUNCTION lotline_forbid_mutation();",
            f'CREATE TRIGGER "{table}_no_truncate" BEFORE TRUNCATE ON "{table}" '
            "FOR EACH STATEMENT EXECUTE FUNCTION lotline_forbid_mutation();",
        ],
        reverse_sql=[
            f'DROP TRIGGER IF EXISTS "{table}_no_update_delete" ON "{table}";',
            f'DROP TRIGGER IF EXISTS "{table}_no_truncate" ON "{table}";',
        ],
    )
