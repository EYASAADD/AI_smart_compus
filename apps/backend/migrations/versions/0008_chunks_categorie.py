"""SA-45 : catégorie des morceaux indexés (chunks.categorie)

Permet de filtrer la recherche par thème (FRAIS, ADMISSION, FORMATION...). Un morceau de document reprend
son type_document ; un morceau de page web reçoit la catégorie de son URL (data/rag_sources.json).

Revision ID: 0008
Revises: 0007
Create Date: 2026-12-07
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa

revision: str = "0008"
down_revision: Union[str, None] = "0007"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

CATEGORIES = (
    "ADMISSION", "FRAIS", "PLAN_ETUDES", "REGLEMENT", "GUIDE", "CALENDRIER", "INTERNATIONAL", "QUALITE", "AUTRE",
    "FORMATION", "PRESENTATION", "VIE_ETUDIANTE",
)


def upgrade() -> None:
    with op.batch_alter_table("chunks", schema=None) as batch_op:
        batch_op.add_column(sa.Column("categorie", sa.String(), server_default="AUTRE", nullable=False))
        batch_op.create_check_constraint(
            "ck_chunks_categorie", f"categorie IN ({', '.join(repr(c) for c in CATEGORIES)})"
        )
        batch_op.create_index("ix_chunks_categorie", ["categorie"])


def downgrade() -> None:
    with op.batch_alter_table("chunks", schema=None) as batch_op:
        batch_op.drop_index("ix_chunks_categorie")
        batch_op.drop_constraint("ck_chunks_categorie", type_="check")
        batch_op.drop_column("categorie")
