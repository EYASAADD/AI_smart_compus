"""SA-14 : documents du RAG (sites officiels IIT / ISB) et synchronisation

- sources_web      : sites officiels à explorer
- pages_web        : pages collectées, avec hash SHA-256 pour détecter les changements
- chunks           : morceaux de texte + vecteur pgvector (index HNSW, distance cosinus)
- synchronisations : journal de chaque passage du robot de synchronisation

Revision ID: 0003
Revises: 0002
Create Date: 2026-11-27
"""
from typing import Sequence, Union

from alembic import op
import pgvector.sqlalchemy
import sqlalchemy as sa

revision: str = "0003"
down_revision: Union[str, None] = "0002"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

EMBEDDING_DIM = 1024  # figé dans cette migration ; en changer = nouvelle migration


def upgrade() -> None:
    if op.get_bind().dialect.name == "postgresql":
        op.execute("CREATE EXTENSION IF NOT EXISTS vector")

    op.create_table(
        "sources_web",
        sa.Column("id", sa.Integer(), autoincrement=True, nullable=False),
        sa.Column("etablissement", sa.String(), nullable=False),
        sa.Column("nom", sa.String(), nullable=False),
        sa.Column("url_base", sa.String(), nullable=False),
        sa.Column("actif", sa.Boolean(), server_default=sa.text("true"), nullable=False),
        sa.Column("date_creation", sa.DateTime(), nullable=False),
        sa.CheckConstraint("etablissement IN ('IIT', 'ISB')", name="ck_sources_web_etablissement"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("url_base"),
    )
    op.create_table(
        "pages_web",
        sa.Column("id", sa.Integer(), autoincrement=True, nullable=False),
        sa.Column("source_id", sa.Integer(), nullable=False),
        sa.Column("url", sa.String(), nullable=False),
        sa.Column("titre", sa.String(), nullable=True),
        sa.Column("contenu_texte", sa.Text(), nullable=True),
        sa.Column("hash_contenu", sa.String(length=64), nullable=True),
        sa.Column("statut", sa.String(), server_default="ACTIVE", nullable=False),
        sa.Column("date_collecte", sa.DateTime(), nullable=True),
        sa.Column("date_modification", sa.DateTime(), nullable=True),
        sa.CheckConstraint("statut IN ('ACTIVE', 'SUPPRIMEE', 'ERREUR')", name="ck_pages_web_statut"),
        sa.ForeignKeyConstraint(["source_id"], ["sources_web.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("url"),
    )
    op.create_index("ix_pages_web_source_id", "pages_web", ["source_id"], unique=False)

    op.create_table(
        "chunks",
        sa.Column("id", sa.Integer(), autoincrement=True, nullable=False),
        sa.Column("page_id", sa.Integer(), nullable=False),
        sa.Column("ordre", sa.Integer(), nullable=False),
        sa.Column("contenu", sa.Text(), nullable=False),
        sa.Column("nb_tokens", sa.Integer(), nullable=True),
        sa.Column("embedding", pgvector.sqlalchemy.vector.VECTOR(dim=EMBEDDING_DIM), nullable=True),
        sa.Column("date_creation", sa.DateTime(), nullable=False),
        sa.ForeignKeyConstraint(["page_id"], ["pages_web.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("page_id", "ordre", name="uq_chunks_page_ordre"),
    )
    # Index vectoriel HNSW : retrouve vite les morceaux les plus proches d'une question.
    op.create_index(
        "ix_chunks_embedding_hnsw",
        "chunks",
        ["embedding"],
        unique=False,
        postgresql_using="hnsw",
        postgresql_with={"m": 16, "ef_construction": 64},
        postgresql_ops={"embedding": "vector_cosine_ops"},
    )

    op.create_table(
        "synchronisations",
        sa.Column("id", sa.Integer(), autoincrement=True, nullable=False),
        sa.Column("source_id", sa.Integer(), nullable=True),
        sa.Column("debut", sa.DateTime(), nullable=False),
        sa.Column("fin", sa.DateTime(), nullable=True),
        sa.Column("statut", sa.String(), server_default="EN_COURS", nullable=False),
        sa.Column("pages_ajoutees", sa.Integer(), server_default="0", nullable=False),
        sa.Column("pages_modifiees", sa.Integer(), server_default="0", nullable=False),
        sa.Column("pages_supprimees", sa.Integer(), server_default="0", nullable=False),
        sa.Column("pages_inchangees", sa.Integer(), server_default="0", nullable=False),
        sa.Column("message_erreur", sa.Text(), nullable=True),
        sa.CheckConstraint("statut IN ('EN_COURS', 'REUSSIE', 'ECHOUEE')", name="ck_synchronisations_statut"),
        sa.ForeignKeyConstraint(["source_id"], ["sources_web.id"], ondelete="SET NULL"),
        sa.PrimaryKeyConstraint("id"),
    )


def downgrade() -> None:
    op.drop_table("synchronisations")
    op.drop_index("ix_chunks_embedding_hnsw", table_name="chunks")
    op.drop_table("chunks")
    op.drop_index("ix_pages_web_source_id", table_name="pages_web")
    op.drop_table("pages_web")
    op.drop_table("sources_web")
    # L'extension vector est conservée (elle peut servir ailleurs).
