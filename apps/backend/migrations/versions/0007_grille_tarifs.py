"""SA-12 : grille officielle des frais (année d'études, public, langue, profil, source)

- montant passe à Numeric(12, 3) : le dinar a 3 décimales (ex. 9029,475 DT) ;
- détail frais d'inscription / frais de scolarité ;
- année universitaire, année d'études, public (NATIONAL / ETRANGER), langue (FR / ANG),
  profil (STANDARD / DIPLOME_NAU) ;
- lien vers le document officiel d'où vient le montant.

Revision ID: 0007
Revises: 0006
Create Date: 2026-12-04
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa

revision: str = "0007"
down_revision: Union[str, None] = "0006"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    with op.batch_alter_table("tarifs", schema=None) as batch_op:
        batch_op.alter_column(
            "montant", existing_type=sa.Numeric(10, 2), type_=sa.Numeric(12, 3), existing_nullable=False
        )
        batch_op.add_column(sa.Column("annee_universitaire", sa.String(length=9), nullable=True))
        batch_op.add_column(sa.Column("annee_etude", sa.Integer(), nullable=True))
        batch_op.add_column(sa.Column("public", sa.String(), nullable=True))
        batch_op.add_column(sa.Column("langue", sa.String(), nullable=True))
        batch_op.add_column(sa.Column("profil", sa.String(), nullable=True))
        batch_op.add_column(sa.Column("frais_inscription", sa.Numeric(12, 3), nullable=True))
        batch_op.add_column(sa.Column("frais_scolarite", sa.Numeric(12, 3), nullable=True))
        batch_op.add_column(sa.Column("document_id", sa.Integer(), nullable=True))
        batch_op.add_column(sa.Column("reference", sa.String(), nullable=True))
        batch_op.create_foreign_key(
            "tarifs_document_id_fkey", "documents", ["document_id"], ["id"], ondelete="SET NULL"
        )
        batch_op.create_check_constraint("ck_tarifs_public", "public IS NULL OR public IN ('NATIONAL', 'ETRANGER')")
        batch_op.create_check_constraint("ck_tarifs_langue", "langue IS NULL OR langue IN ('FR', 'ANG')")
        batch_op.create_check_constraint(
            "ck_tarifs_profil", "profil IS NULL OR profil IN ('STANDARD', 'DIPLOME_NAU')"
        )
        batch_op.create_check_constraint(
            "ck_tarifs_annee_etude", "annee_etude IS NULL OR annee_etude BETWEEN 1 AND 6"
        )
        batch_op.create_unique_constraint(
            "uq_tarifs_grille",
            ["formation_id", "annee_universitaire", "annee_etude", "public", "langue", "profil"],
            postgresql_nulls_not_distinct=True,
        )


def downgrade() -> None:
    op.execute("DELETE FROM tarifs WHERE annee_etude IS NOT NULL")
    with op.batch_alter_table("tarifs", schema=None) as batch_op:
        batch_op.drop_constraint("uq_tarifs_grille", type_="unique")
        for nom in ("ck_tarifs_annee_etude", "ck_tarifs_profil", "ck_tarifs_langue", "ck_tarifs_public"):
            batch_op.drop_constraint(nom, type_="check")
        batch_op.drop_constraint("tarifs_document_id_fkey", type_="foreignkey")
        for colonne in (
            "reference", "document_id", "frais_scolarite", "frais_inscription",
            "profil", "langue", "public", "annee_etude", "annee_universitaire",
        ):
            batch_op.drop_column(colonne)
        batch_op.alter_column(
            "montant", existing_type=sa.Numeric(12, 3), type_=sa.Numeric(10, 2), existing_nullable=False
        )
