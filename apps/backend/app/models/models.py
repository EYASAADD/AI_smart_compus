"""Modèles de la base relationnelle SmartCampus (PostgreSQL 16 + pgvector).

Toute modification ici doit être suivie d'une migration Alembic :
    docker compose exec backend alembic revision --autogenerate -m "description"
    (relire le fichier généré)  puis  docker compose exec backend alembic upgrade head
"""
import uuid
from datetime import date, datetime, timezone
from decimal import Decimal

from pgvector.sqlalchemy import Vector
from sqlalchemy import (
    Boolean,
    CheckConstraint,
    Date,
    DateTime,
    ForeignKey,
    Index,
    Integer,
    Numeric,
    String,
    Text,
    UniqueConstraint,
    func,
    true,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


def make_id(prefix: str):
    return lambda: f"{prefix}-{uuid.uuid4().hex[:8]}"


def now():
    return datetime.now(timezone.utc)


def valeurs_autorisees(colonne: str, valeurs: tuple[str, ...], nullable: bool = False) -> str:
    """Construit la condition SQL d'une contrainte CHECK « colonne IN (...) »."""
    liste = ", ".join(f"'{v}'" for v in valeurs)
    condition = f"{colonne} IN ({liste})"
    return f"{colonne} IS NULL OR {condition}" if nullable else condition


# --- Valeurs métier autorisées (garanties par la base, pas seulement par l'API) ---
ETABLISSEMENTS = ("IIT", "ISB")
ROLES = ("CANDIDAT", "RESPONSABLE_ACADEMIQUE", "RESPONSABLE_ENTRETIEN", "DIRECTION", "ADMINISTRATEUR")
STATUTS_CANDIDATURE = ("SOUMISE", "EN_COURS", "ENTRETIEN_PLANIFIE", "ACCEPTEE", "REFUSEE")
STATUTS_ENTRETIEN = ("CRENEAUX_PROPOSES", "CRENEAU_CHOISI", "CONFIRME", "DECIDE")
DECISIONS = ("ACCEPTEE", "REFUSEE", "COMPLEMENT_DEMANDE", "FAVORABLE", "DEFAVORABLE", "EN_DELIBERATION")
AUTEURS_MESSAGE = ("CANDIDAT", "ASSISTANT")
STATUTS_PAGE = ("ACTIVE", "SUPPRIMEE", "ERREUR")
STATUTS_SYNCHRO = ("EN_COURS", "REUSSIE", "ECHOUEE")

# Taille des vecteurs : doit correspondre au modèle d'embedding retenu pour le RAG.
# 1024 = bge-m3, multilingual-e5-large, voyage-3.5... Changer cette valeur = nouvelle migration.
EMBEDDING_DIM = 1024


# =====================================================================
# SA-13 — Utilisateurs et candidatures
# =====================================================================
class User(Base):
    __tablename__ = "users"
    __table_args__ = (
        CheckConstraint(valeurs_autorisees("role", ROLES), name="ck_users_role"),
        CheckConstraint(valeurs_autorisees("etablissement", ETABLISSEMENTS, nullable=True), name="ck_users_etablissement"),
    )
    id: Mapped[str] = mapped_column(String, primary_key=True, default=make_id("user"))
    email: Mapped[str] = mapped_column(String, unique=True, index=True)
    mot_de_passe_hash: Mapped[str] = mapped_column(String)
    role: Mapped[str] = mapped_column(String, default="CANDIDAT")
    etablissement: Mapped[str | None] = mapped_column(String, nullable=True)  # IIT ou ISB (responsables)
    actif: Mapped[bool] = mapped_column(Boolean, default=True, server_default=true())
    date_creation: Mapped[datetime] = mapped_column(DateTime, default=now)
    profil: Mapped["ProfilCandidat | None"] = relationship(back_populates="user", cascade="all, delete-orphan")


class ProfilCandidat(Base):
    """Informations personnelles du candidat, conservées d'une candidature à l'autre."""
    __tablename__ = "profils_candidats"
    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    user_id: Mapped[str] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), unique=True)
    nom: Mapped[str | None] = mapped_column(String(100), nullable=True)
    prenom: Mapped[str | None] = mapped_column(String(100), nullable=True)
    telephone: Mapped[str | None] = mapped_column(String(30), nullable=True)
    date_naissance: Mapped[date | None] = mapped_column(Date, nullable=True)
    ville: Mapped[str | None] = mapped_column(String(100), nullable=True)
    niveau_scolaire: Mapped[str | None] = mapped_column(String, nullable=True)
    date_mise_a_jour: Mapped[datetime] = mapped_column(DateTime, default=now, onupdate=now)
    user: Mapped["User"] = relationship(back_populates="profil")


# =====================================================================
# SA-12 — Catalogue des formations
# =====================================================================
class Formation(Base):
    __tablename__ = "formations"
    __table_args__ = (
        CheckConstraint(valeurs_autorisees("etablissement", ETABLISSEMENTS), name="ck_formations_etablissement"),
        UniqueConstraint("etablissement", "nom", name="uq_formations_etablissement_nom"),
    )
    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    nom: Mapped[str] = mapped_column(String)
    etablissement: Mapped[str] = mapped_column(String)  # IIT ou ISB
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    niveau: Mapped[str | None] = mapped_column(String, nullable=True)  # Licence, Ingénieur, Master...
    duree: Mapped[str | None] = mapped_column(String, nullable=True)  # ex. « 3 ans »
    modalite: Mapped[str | None] = mapped_column(String, nullable=True)  # ex. « Présentiel, temps plein »
    url_source: Mapped[str | None] = mapped_column(String, nullable=True)  # page officielle d'origine
    actif: Mapped[bool] = mapped_column(Boolean, default=True, server_default=true())
    date_mise_a_jour: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)
    conditions: Mapped[list["Condition"]] = relationship(back_populates="formation")
    tarifs: Mapped[list["Tarif"]] = relationship(back_populates="formation")


class Condition(Base):
    __tablename__ = "conditions"
    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    formation_id: Mapped[int] = mapped_column(ForeignKey("formations.id"))
    texte: Mapped[str] = mapped_column(Text)
    formation: Mapped["Formation"] = relationship(back_populates="conditions")


class Tarif(Base):
    __tablename__ = "tarifs"
    __table_args__ = (CheckConstraint("montant >= 0", name="ck_tarifs_montant_positif"),)
    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    formation_id: Mapped[int] = mapped_column(ForeignKey("formations.id"))
    montant: Mapped[Decimal] = mapped_column(Numeric(10, 2))  # montant exact (pas de float pour l'argent)
    devise: Mapped[str] = mapped_column(String, default="TND")
    periode: Mapped[str] = mapped_column(String, default="annuel")
    formation: Mapped["Formation"] = relationship(back_populates="tarifs")


# =====================================================================
# Conversations avec l'assistant
# =====================================================================
class Conversation(Base):
    __tablename__ = "conversations"
    id: Mapped[str] = mapped_column(String, primary_key=True, default=lambda: f"conversation-{uuid.uuid4().hex}")
    user_id: Mapped[str | None] = mapped_column(ForeignKey("users.id"), nullable=True)  # vide = visiteur
    date_creation: Mapped[datetime] = mapped_column(DateTime, default=now)
    # SA-25 : une conversation de visiteur expire après une période d'inactivité.
    derniere_activite: Mapped[datetime] = mapped_column(DateTime, default=now, server_default=func.now())
    # SA-29 : date à laquelle la conversation du visiteur a été rattachée à son compte.
    date_rattachement: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)
    messages: Mapped[list["Message"]] = relationship(back_populates="conversation")


class Message(Base):
    __tablename__ = "messages"
    __table_args__ = (CheckConstraint(valeurs_autorisees("auteur", AUTEURS_MESSAGE), name="ck_messages_auteur"),)
    id: Mapped[str] = mapped_column(String, primary_key=True, default=make_id("message"))
    conversation_id: Mapped[str] = mapped_column(ForeignKey("conversations.id"))
    auteur: Mapped[str] = mapped_column(String)  # CANDIDAT ou ASSISTANT
    contenu: Mapped[str] = mapped_column(Text)
    date_creation: Mapped[datetime] = mapped_column(DateTime, default=now)
    conversation: Mapped["Conversation"] = relationship(back_populates="messages")


# =====================================================================
# SA-13 — Candidatures, consentements, entretiens
# =====================================================================
class Application(Base):
    __tablename__ = "applications"
    __table_args__ = (
        UniqueConstraint("user_id", "formation_id", name="uq_applications_user_formation"),
        CheckConstraint(valeurs_autorisees("statut", STATUTS_CANDIDATURE), name="ck_applications_statut"),
    )
    id: Mapped[str] = mapped_column(String, primary_key=True, default=make_id("application"))
    user_id: Mapped[str] = mapped_column(ForeignKey("users.id"))
    formation_id: Mapped[int] = mapped_column(ForeignKey("formations.id"))
    statut: Mapped[str] = mapped_column(String, default="SOUMISE")
    date_creation: Mapped[datetime] = mapped_column(DateTime, default=now)
    # Copie des informations au moment du dépôt (le profil peut changer ensuite).
    nom: Mapped[str | None] = mapped_column(String, nullable=True)
    prenom: Mapped[str | None] = mapped_column(String, nullable=True)
    telephone: Mapped[str | None] = mapped_column(String, nullable=True)
    niveau_scolaire: Mapped[str | None] = mapped_column(String, nullable=True)
    projet_professionnel: Mapped[str | None] = mapped_column(Text, nullable=True)


class Consent(Base):
    __tablename__ = "consents"
    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    application_id: Mapped[str] = mapped_column(ForeignKey("applications.id"))
    accepte: Mapped[bool] = mapped_column(Boolean)
    date: Mapped[datetime] = mapped_column(DateTime, default=now)


class Interview(Base):
    __tablename__ = "interviews"
    __table_args__ = (
        CheckConstraint(valeurs_autorisees("statut", STATUTS_ENTRETIEN), name="ck_interviews_statut"),
        CheckConstraint(valeurs_autorisees("decision", DECISIONS, nullable=True), name="ck_interviews_decision"),
    )
    id: Mapped[str] = mapped_column(String, primary_key=True, default=make_id("interview"))
    application_id: Mapped[str] = mapped_column(ForeignKey("applications.id"))
    responsable_id: Mapped[str | None] = mapped_column(ForeignKey("users.id"), nullable=True)
    statut: Mapped[str] = mapped_column(String, default="CRENEAUX_PROPOSES")
    creneau_choisi: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)
    decision: Mapped[str | None] = mapped_column(String, nullable=True)
    slots: Mapped[list["InterviewSlot"]] = relationship(back_populates="interview")


class InterviewSlot(Base):
    __tablename__ = "interview_slots"
    __table_args__ = (CheckConstraint("fin > debut", name="ck_interview_slots_fin_apres_debut"),)
    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    interview_id: Mapped[str] = mapped_column(ForeignKey("interviews.id"))
    debut: Mapped[datetime] = mapped_column(DateTime)
    fin: Mapped[datetime] = mapped_column(DateTime)
    interview: Mapped["Interview"] = relationship(back_populates="slots")


# =====================================================================
# SA-14 — Documents du RAG : sites officiels IIT / ISB et synchronisation
# =====================================================================
class SourceWeb(Base):
    """Un site officiel à explorer (ex. le site de l'IIT, celui de l'ISB)."""
    __tablename__ = "sources_web"
    __table_args__ = (
        CheckConstraint(valeurs_autorisees("etablissement", ETABLISSEMENTS), name="ck_sources_web_etablissement"),
    )
    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    etablissement: Mapped[str] = mapped_column(String)
    nom: Mapped[str] = mapped_column(String)
    url_base: Mapped[str] = mapped_column(String, unique=True)
    actif: Mapped[bool] = mapped_column(Boolean, default=True, server_default=true())
    date_creation: Mapped[datetime] = mapped_column(DateTime, default=now)
    pages: Mapped[list["PageWeb"]] = relationship(back_populates="source", cascade="all, delete-orphan")


class PageWeb(Base):
    """Une page collectée. Le hash du contenu permet de savoir si elle a changé."""
    __tablename__ = "pages_web"
    __table_args__ = (CheckConstraint(valeurs_autorisees("statut", STATUTS_PAGE), name="ck_pages_web_statut"),)
    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    source_id: Mapped[int] = mapped_column(ForeignKey("sources_web.id", ondelete="CASCADE"), index=True)
    url: Mapped[str] = mapped_column(String, unique=True)
    titre: Mapped[str | None] = mapped_column(String, nullable=True)
    contenu_texte: Mapped[str | None] = mapped_column(Text, nullable=True)  # texte nettoyé (sans HTML)
    hash_contenu: Mapped[str | None] = mapped_column(String(64), nullable=True)  # SHA-256
    statut: Mapped[str] = mapped_column(String, default="ACTIVE", server_default="ACTIVE")
    date_collecte: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)  # dernière visite
    date_modification: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)  # dernier changement réel
    source: Mapped["SourceWeb"] = relationship(back_populates="pages")
    chunks: Mapped[list["Chunk"]] = relationship(back_populates="page", cascade="all, delete-orphan")


class Chunk(Base):
    """Un morceau de page et son vecteur, utilisé pour la recherche du RAG."""
    __tablename__ = "chunks"
    __table_args__ = (
        UniqueConstraint("page_id", "ordre", name="uq_chunks_page_ordre"),
        Index(
            "ix_chunks_embedding_hnsw",
            "embedding",
            postgresql_using="hnsw",
            postgresql_with={"m": 16, "ef_construction": 64},
            postgresql_ops={"embedding": "vector_cosine_ops"},
        ),
    )
    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    page_id: Mapped[int] = mapped_column(ForeignKey("pages_web.id", ondelete="CASCADE"))
    ordre: Mapped[int] = mapped_column(Integer)  # position du morceau dans la page
    contenu: Mapped[str] = mapped_column(Text)
    nb_tokens: Mapped[int | None] = mapped_column(Integer, nullable=True)
    embedding: Mapped[list[float] | None] = mapped_column(Vector(EMBEDDING_DIM), nullable=True)
    date_creation: Mapped[datetime] = mapped_column(DateTime, default=now)
    page: Mapped["PageWeb"] = relationship(back_populates="chunks")


class Synchronisation(Base):
    """Journal de chaque passage du robot de synchronisation."""
    __tablename__ = "synchronisations"
    __table_args__ = (CheckConstraint(valeurs_autorisees("statut", STATUTS_SYNCHRO), name="ck_synchronisations_statut"),)
    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    source_id: Mapped[int | None] = mapped_column(ForeignKey("sources_web.id", ondelete="SET NULL"), nullable=True)
    debut: Mapped[datetime] = mapped_column(DateTime, default=now)
    fin: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)
    statut: Mapped[str] = mapped_column(String, default="EN_COURS", server_default="EN_COURS")
    pages_ajoutees: Mapped[int] = mapped_column(Integer, default=0, server_default="0")
    pages_modifiees: Mapped[int] = mapped_column(Integer, default=0, server_default="0")
    pages_supprimees: Mapped[int] = mapped_column(Integer, default=0, server_default="0")
    pages_inchangees: Mapped[int] = mapped_column(Integer, default=0, server_default="0")
    message_erreur: Mapped[str | None] = mapped_column(Text, nullable=True)
