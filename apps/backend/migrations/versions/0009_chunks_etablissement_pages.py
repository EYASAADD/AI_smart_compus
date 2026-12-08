"""SA-46 : informations associées aux passages de la base vectorielle

- chunks.etablissement : copié du document ou du site d'origine ; la recherche filtre dessus
  (une question sur l'IIT ne doit jamais remonter un passage de l'ISB) ;
- chunks.page_debut / page_fin : pages du PDF couvertes, pour citer la source (SA-55).

Les morceaux déjà indexés reçoivent leur établissement ici ; leurs pages sont remplies en relançant
`python indexer.py --forcer`.

Revision ID: 0009
Revises: 0008
Create Date: 2026-12-08
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa

revision: str = "0009"
down_revision: Union[str, None] = "0008"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    with op.batch_alter_table("chunks", schema=None) as batch_op:
        batch_op.add_column(sa.Column("etablissement", sa.String(), nullable=True))
        batch_op.add_column(sa.Column("page_debut", sa.Integer(), nullable=True))
        batch_op.add_column(sa.Column("page_fin", sa.Integer(), nullable=True))

    op.execute(
        "UPDATE chunks SET etablissement = d.etablissement FROM documents d WHERE chunks.document_id = d.id"
    )
    op.execute(
        "UPDATE chunks SET etablissement = s.etablissement FROM pages_web p JOIN sources_web s ON s.id = p.source_id "
        "WHERE chunks.page_id = p.id"
    )

    with op.batch_alter_table("chunks", schema=None) as batch_op:
        batch_op.alter_column("etablissement", existing_type=sa.String(), nullable=False)
        batch_op.create_check_constraint("ck_chunks_etablissement", "etablissement IN ('IIT', 'ISB')")
        batch_op.create_check_constraint("ck_chunks_pages", "page_fin IS NULL OR page_fin >= page_debut")
        batch_op.create_index("ix_chunks_etablissement", ["etablissement"])


def downgrade() -> None:
    with op.batch_alter_table("chunks", schema=None) as batch_op:
        batch_op.drop_index("ix_chunks_etablissement")
        batch_op.drop_constraint("ck_chunks_pages", type_="check")
        batch_op.drop_constraint("ck_chunks_etablissement", type_="check")
        batch_op.drop_column("page_fin")
        batch_op.drop_column("page_debut")
        batch_op.drop_column("etablissement")
