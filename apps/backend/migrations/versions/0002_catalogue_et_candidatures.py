"""SA-12 / SA-13 : catalogue réel, comptes actifs, profil candidat, règles métier en base

- formations : niveau, durée, URL de la page officielle, actif, date de mise à jour ;
  une formation est unique par (établissement, nom)
- tarifs.montant : float -> Numeric(10, 2) (montant exact) et montant >= 0
- users.actif : permet de désactiver un compte sans le supprimer
- profils_candidats : informations personnelles du candidat (reprises de sa dernière candidature)
- applications : une seule candidature par (candidat, formation)
- contraintes CHECK sur les rôles, établissements, statuts, décisions et auteurs de message

Revision ID: 0002
Revises: 0001
Create Date: 2026-11-27
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa

revision: str = "0002"
down_revision: Union[str, None] = "0001"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

# Les valeurs sont recopiées ici volontairement : une migration est figée
# et ne doit pas changer si les constantes de models.py évoluent plus tard.
CHECKS = {
    "users": [
        ("ck_users_role", "role IN ('CANDIDAT', 'RESPONSABLE_ACADEMIQUE', 'RESPONSABLE_ENTRETIEN', 'DIRECTION', 'ADMINISTRATEUR')"),
        ("ck_users_etablissement", "etablissement IS NULL OR etablissement IN ('IIT', 'ISB')"),
    ],
    "formations": [
        ("ck_formations_etablissement", "etablissement IN ('IIT', 'ISB')"),
    ],
    "tarifs": [
        ("ck_tarifs_montant_positif", "montant >= 0"),
    ],
    "applications": [
        ("ck_applications_statut", "statut IN ('SOUMISE', 'EN_COURS', 'ENTRETIEN_PLANIFIE', 'ACCEPTEE', 'REFUSEE')"),
    ],
    "interviews": [
        ("ck_interviews_statut", "statut IN ('CRENEAUX_PROPOSES', 'CRENEAU_CHOISI', 'CONFIRME', 'DECIDE')"),
        ("ck_interviews_decision", "decision IS NULL OR decision IN ('ACCEPTEE', 'REFUSEE', 'COMPLEMENT_DEMANDE', 'FAVORABLE', 'DEFAVORABLE', 'EN_DELIBERATION')"),
    ],
    "interview_slots": [
        ("ck_interview_slots_fin_apres_debut", "fin > debut"),
    ],
    "messages": [
        ("ck_messages_auteur", "auteur IN ('CANDIDAT', 'ASSISTANT')"),
    ],
}


def upgrade() -> None:
    # --- SA-12 : catalogue ---
    with op.batch_alter_table("formations", schema=None) as batch_op:
        batch_op.add_column(sa.Column("niveau", sa.String(), nullable=True))
        batch_op.add_column(sa.Column("duree", sa.String(), nullable=True))
        batch_op.add_column(sa.Column("url_source", sa.String(), nullable=True))
        batch_op.add_column(sa.Column("actif", sa.Boolean(), server_default=sa.text("true"), nullable=False))
        batch_op.add_column(sa.Column("date_mise_a_jour", sa.DateTime(), nullable=True))
        batch_op.create_unique_constraint("uq_formations_etablissement_nom", ["etablissement", "nom"])

    with op.batch_alter_table("tarifs", schema=None) as batch_op:
        batch_op.alter_column(
            "montant",
            existing_type=sa.Float(),
            type_=sa.Numeric(precision=10, scale=2),
            existing_nullable=False,
        )

    # --- SA-13 : utilisateurs et candidatures ---
    with op.batch_alter_table("users", schema=None) as batch_op:
        batch_op.add_column(sa.Column("actif", sa.Boolean(), server_default=sa.text("true"), nullable=False))

    with op.batch_alter_table("applications", schema=None) as batch_op:
        batch_op.create_unique_constraint("uq_applications_user_formation", ["user_id", "formation_id"])

    op.create_table(
        "profils_candidats",
        sa.Column("id", sa.Integer(), autoincrement=True, nullable=False),
        sa.Column("user_id", sa.String(), nullable=False),
        sa.Column("nom", sa.String(length=100), nullable=True),
        sa.Column("prenom", sa.String(length=100), nullable=True),
        sa.Column("telephone", sa.String(length=30), nullable=True),
        sa.Column("date_naissance", sa.Date(), nullable=True),
        sa.Column("ville", sa.String(length=100), nullable=True),
        sa.Column("niveau_scolaire", sa.String(), nullable=True),
        sa.Column("date_mise_a_jour", sa.DateTime(), nullable=False),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("user_id"),
    )

    # Reprise des données : chaque candidat reçoit un profil rempli à partir
    # de sa candidature la plus récente.
    op.execute(
        """
        INSERT INTO profils_candidats (user_id, nom, prenom, telephone, niveau_scolaire, date_mise_a_jour)
        SELECT a.user_id, a.nom, a.prenom, a.telephone, a.niveau_scolaire, CURRENT_TIMESTAMP
        FROM applications a
        WHERE a.id = (
            SELECT a2.id FROM applications a2
            WHERE a2.user_id = a.user_id
            ORDER BY a2.date_creation DESC, a2.id DESC
            LIMIT 1
        )
        """
    )

    # --- Règles métier garanties par la base (non détectées par --autogenerate) ---
    for table, checks in CHECKS.items():
        with op.batch_alter_table(table, schema=None) as batch_op:
            for nom, condition in checks:
                batch_op.create_check_constraint(nom, condition)


def downgrade() -> None:
    for table, checks in CHECKS.items():
        with op.batch_alter_table(table, schema=None) as batch_op:
            for nom, _ in checks:
                batch_op.drop_constraint(nom, type_="check")

    op.drop_table("profils_candidats")

    with op.batch_alter_table("applications", schema=None) as batch_op:
        batch_op.drop_constraint("uq_applications_user_formation", type_="unique")

    with op.batch_alter_table("users", schema=None) as batch_op:
        batch_op.drop_column("actif")

    with op.batch_alter_table("tarifs", schema=None) as batch_op:
        batch_op.alter_column(
            "montant",
            existing_type=sa.Numeric(precision=10, scale=2),
            type_=sa.Float(),
            existing_nullable=False,
        )

    with op.batch_alter_table("formations", schema=None) as batch_op:
        batch_op.drop_constraint("uq_formations_etablissement_nom", type_="unique")
        batch_op.drop_column("date_mise_a_jour")
        batch_op.drop_column("actif")
        batch_op.drop_column("url_source")
        batch_op.drop_column("duree")
        batch_op.drop_column("niveau")
