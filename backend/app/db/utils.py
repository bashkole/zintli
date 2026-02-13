"""DB utilities for compatibility with mixed TEXT/UUID columns in production."""
from uuid import UUID

from sqlalchemy import cast
from sqlalchemy.dialects.postgresql import UUID as PG_UUID
from sqlalchemy.sql.elements import BinaryExpression
from sqlalchemy.sql.schema import Column


def org_id_eq(column: Column, organization_id: UUID) -> BinaryExpression:
    """Compare organization_id so it works when DB column is TEXT or UUID."""
    return cast(column, PG_UUID) == organization_id


def col_eq_uuid(column: Column, value: UUID | None) -> BinaryExpression | None:
    """Compare column to UUID; works when DB column is TEXT or UUID. Returns None if value is None."""
    if value is None:
        return None
    return cast(column, PG_UUID) == value
