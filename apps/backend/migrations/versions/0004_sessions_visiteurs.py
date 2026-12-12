"""SA-25 / SA-29 : sessions visiteurs (expiration) et rattachement à un compte

- conversations.derniere_activite : sert à faire expirer les conversations de visiteurs
  inactives (reprise : date du dernier message, sinon date de création)
- conversations.date_rattachement : date à laquelle un visiteur a rattaché
  sa conversation à son compte candidat

Revision ID: 0004
Revises: 0003
Create Date: 2026-12-01
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa

revision: str = "0004"
down_revision: Union[str, None] = "0003"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    with op.batch_alter_table("conversations", schema=None) as batch_op:
        batch_op.add_column(sa.Column("derniere_activite", sa.DateTime(), nullable=True))
        batch_op.add_column(sa.Column("date_rattachement", sa.DateTime(), nullable=True))

    # Reprise des conversations existantes.
    op.execute(
        """
        UPDATE conversations SET derniere_activite = COALESCE(
            (SELECT MAX(m.date_creation) FROM messages m WHERE m.conversation_id = conversations.id),
            conversations.date_creation
        )
        """
    )

    with op.batch_alter_table("conversations", schema=None) as batch_op:
        batch_op.alter_column(
            "derniere_activite",
            existing_type=sa.DateTime(),
            nullable=False,
            server_default=sa.func.now(),
        )


def downgrade() -> None:
    with op.batch_alter_table("conversations", schema=None) as batch_op:
        batch_op.drop_column("date_rattachement")
        batch_op.drop_column("derniere_activite")
