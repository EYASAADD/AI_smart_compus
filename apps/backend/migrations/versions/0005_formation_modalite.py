"""Catalogue : modalité de la formation

Décision d'équipe : le site affiche seulement nom, établissement, niveau, durée et modalité.
Le reste (conditions, pièces, frais, programme, débouchés...) est donné par l'assistant (RAG + LLM).
Les tables conditions et tarifs sont conservées (SA-12, SA-21) mais ne sont plus affichées sur le site.

Revision ID: 0005
Revises: 0004
Create Date: 2026-12-03
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa

revision: str = "0005"
down_revision: Union[str, None] = "0004"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    with op.batch_alter_table("formations", schema=None) as batch_op:
        batch_op.add_column(sa.Column("modalite", sa.String(), nullable=True))


def downgrade() -> None:
    with op.batch_alter_table("formations", schema=None) as batch_op:
        batch_op.drop_column("modalite")
