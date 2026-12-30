"""add owner to recyclers

Revision ID: e757a372b5f9
Revises: aa0ab1674cf1
"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = 'e757a372b5f9'
down_revision: Union[str, Sequence[str], None] = 'aa0ab1674cf1'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column(
        'recyclers',
        sa.Column('owner_id', sa.Uuid(), nullable=True)
    )

    op.create_foreign_key(
        'fk_recyclers_owner_id_users',
        'recyclers',
        'users',
        ['owner_id'],
        ['id'],
        ondelete='SET NULL'
    )


def downgrade() -> None:
    op.drop_constraint(
        'fk_recyclers_owner_id_users',
        'recyclers',
        type_='foreignkey'
    )

    op.drop_column('recyclers', 'owner_id')