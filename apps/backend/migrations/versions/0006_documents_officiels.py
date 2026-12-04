"""SA-41 / SA-42 : documents officiels (fichiers déposés et leurs informations)

- documents : fichier (chemin, type, taille, empreinte SHA-256, version) + informations
  (établissement, titre, type, formation liée, adresse officielle) + cycle de vie
  (BROUILLON -> PUBLIE -> ARCHIVE) + suivi de l'indexation RAG
- chunks    : un morceau provient maintenant d'une page web OU d'un document

Revision ID: 0006
Revises: 0005
Create Date: 2026-12-03
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa

revision: str = "0006"
down_revision: Union[str, None] = "0005"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

TYPES_DOCUMENT = (
    "ADMISSION", "FRAIS", "PLAN_ETUDES", "REGLEMENT", "GUIDE", "CALENDRIER", "INTERNATIONAL", "QUALITE", "AUTRE",
)


def dans(colonne: str, valeurs: tuple[str, ...]) -> str:
    return f"{colonne} IN ({', '.join(repr(v) for v in valeurs)})"


def upgrade() -> None:
    op.create_table(
        "documents",
        sa.Column("id", sa.Integer(), autoincrement=True, nullable=False),
        sa.Column("etablissement", sa.String(), nullable=False),
        sa.Column("titre", sa.String(), nullable=False),
        sa.Column("type_document", sa.String(), nullable=False),
        sa.Column("description", sa.Text(), nullable=True),
        sa.Column("formation_id", sa.Integer(), nullable=True),
        sa.Column("url_source", sa.String(), nullable=True),
        sa.Column("page_origine", sa.String(), nullable=True),
        sa.Column("nom_fichier", sa.String(), nullable=False),
        sa.Column("chemin_fichier", sa.String(), nullable=False),
        sa.Column("type_mime", sa.String(), nullable=False),
        sa.Column("taille_octets", sa.Integer(), nullable=False),
        sa.Column("hash_fichier", sa.String(length=64), nullable=False),
        sa.Column("version", sa.Integer(), server_default="1", nullable=False),
        sa.Column("statut", sa.String(), server_default="BROUILLON", nullable=False),
        sa.Column("statut_indexation", sa.String(), server_default="EN_ATTENTE", nullable=False),
        sa.Column("message_erreur", sa.Text(), nullable=True),
        sa.Column("contenu_texte", sa.Text(), nullable=True),
        sa.Column("depose_par", sa.String(), nullable=True),
        sa.Column("date_creation", sa.DateTime(), nullable=False),
        sa.Column("date_mise_a_jour", sa.DateTime(), nullable=False),
        sa.Column("date_publication", sa.DateTime(), nullable=True),
        sa.CheckConstraint(dans("etablissement", ("IIT", "ISB")), name="ck_documents_etablissement"),
        sa.CheckConstraint(dans("type_document", TYPES_DOCUMENT), name="ck_documents_type"),
        sa.CheckConstraint(dans("statut", ("BROUILLON", "PUBLIE", "ARCHIVE")), name="ck_documents_statut"),
        sa.CheckConstraint(
            dans("statut_indexation", ("EN_ATTENTE", "INDEXE", "ERREUR")), name="ck_documents_statut_indexation"
        ),
        sa.CheckConstraint("taille_octets > 0", name="ck_documents_taille"),
        sa.CheckConstraint("version >= 1", name="ck_documents_version"),
        sa.ForeignKeyConstraint(["formation_id"], ["formations.id"], ondelete="SET NULL"),
        sa.ForeignKeyConstraint(["depose_par"], ["users.id"], ondelete="SET NULL"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("hash_fichier"),
    )
    op.create_index("ix_documents_etablissement", "documents", ["etablissement"])
    op.create_index("ix_documents_formation_id", "documents", ["formation_id"])

    with op.batch_alter_table("chunks", schema=None) as batch_op:
        batch_op.add_column(sa.Column("document_id", sa.Integer(), nullable=True))
        batch_op.alter_column("page_id", existing_type=sa.Integer(), nullable=True)
        batch_op.create_foreign_key(
            "chunks_document_id_fkey", "documents", ["document_id"], ["id"], ondelete="CASCADE"
        )
        batch_op.create_index("ix_chunks_document_id", ["document_id"])
        batch_op.create_unique_constraint("uq_chunks_document_ordre", ["document_id", "ordre"])
        batch_op.create_check_constraint("ck_chunks_une_seule_origine", "(page_id IS NULL) <> (document_id IS NULL)")


def downgrade() -> None:
    op.execute("DELETE FROM chunks WHERE document_id IS NOT NULL")
    with op.batch_alter_table("chunks", schema=None) as batch_op:
        batch_op.drop_constraint("ck_chunks_une_seule_origine", type_="check")
        batch_op.drop_constraint("uq_chunks_document_ordre", type_="unique")
        batch_op.drop_index("ix_chunks_document_id")
        batch_op.drop_constraint("chunks_document_id_fkey", type_="foreignkey")
        batch_op.drop_column("document_id")
        batch_op.alter_column("page_id", existing_type=sa.Integer(), nullable=False)
    op.drop_index("ix_documents_formation_id", table_name="documents")
    op.drop_index("ix_documents_etablissement", table_name="documents")
    op.drop_table("documents")
