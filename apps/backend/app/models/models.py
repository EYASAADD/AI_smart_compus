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
# Grille des frais (SA-12)
PUBLICS_TARIF = ("NATIONAL", "ETRANGER")
LANGUES_TARIF = ("FR", "ANG")
PROFILS_TARIF = ("STANDARD", "DIPLOME_NAU")  # DIPLOME_NAU : tarif réduit des diplômés Licence/Préparatoire NAU
# SA-41 / SA-42 : documents officiels (PDF, Word, texte) qui alimentent le RAG
TYPES_DOCUMENT = (
    "ADMISSION", "FRAIS", "PLAN_ETUDES", "REGLEMENT", "GUIDE", "CALENDRIER", "INTERNATIONAL", "QUALITE", "AUTRE",
)
STATUTS_DOCUMENT = ("BROUILLON", "PUBLIE", "ARCHIVE")  # seuls les documents PUBLIE vont dans le RAG
STATUTS_INDEXATION = ("EN_ATTENTE", "INDEXE", "ERREUR")  # suivi du traitement RAG (SA-44 à SA-50)
# SA-45 : thème d'un morceau indexé, pour filtrer la recherche. Un morceau de document reprend son
# type_document ; un morceau de page web reçoit la catégorie de son URL (data/rag_sources.json).
CATEGORIES_CHUNK = TYPES_DOCUMENT + ("FORMATION", "PRESENTATION", "VIE_ETUDIANTE")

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
    """Frais d'une formation pour une année d'études et un public donnés (grille officielle DC-RF-01).

    montant = frais_inscription + frais_scolarite. Les montants ont 3 décimales (millimes du dinar).
    Les colonnes ajoutées en 0007 sont facultatives pour garder les anciens tarifs de démonstration.
    """
    __tablename__ = "tarifs"
    __table_args__ = (
        CheckConstraint("montant >= 0", name="ck_tarifs_montant_positif"),
        CheckConstraint(valeurs_autorisees("public", PUBLICS_TARIF, nullable=True), name="ck_tarifs_public"),
        CheckConstraint(valeurs_autorisees("langue", LANGUES_TARIF, nullable=True), name="ck_tarifs_langue"),
        CheckConstraint(valeurs_autorisees("profil", PROFILS_TARIF, nullable=True), name="ck_tarifs_profil"),
        CheckConstraint("annee_etude IS NULL OR annee_etude BETWEEN 1 AND 6", name="ck_tarifs_annee_etude"),
        UniqueConstraint(
            "formation_id", "annee_universitaire", "annee_etude", "public", "langue", "profil",
            name="uq_tarifs_grille", postgresql_nulls_not_distinct=True,
        ),
    )
    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    formation_id: Mapped[int] = mapped_column(ForeignKey("formations.id"))
    montant: Mapped[Decimal] = mapped_column(Numeric(12, 3))  # montant exact (pas de float pour l'argent)
    devise: Mapped[str] = mapped_column(String, default="TND")
    periode: Mapped[str] = mapped_column(String, default="annuel")
    annee_universitaire: Mapped[str | None] = mapped_column(String(9), nullable=True)  # ex. « 2026-2027 »
    annee_etude: Mapped[int | None] = mapped_column(Integer, nullable=True)  # 1 = 1ère année
    public: Mapped[str | None] = mapped_column(String, nullable=True)  # NATIONAL ou ETRANGER
    langue: Mapped[str | None] = mapped_column(String, nullable=True)  # FR, ANG ; vide = non précisé
    profil: Mapped[str | None] = mapped_column(String, nullable=True)  # STANDARD ou DIPLOME_NAU
    frais_inscription: Mapped[Decimal | None] = mapped_column(Numeric(12, 3), nullable=True)
    frais_scolarite: Mapped[Decimal | None] = mapped_column(Numeric(12, 3), nullable=True)
    document_id: Mapped[int | None] = mapped_column(ForeignKey("documents.id", ondelete="SET NULL"), nullable=True)
    reference: Mapped[str | None] = mapped_column(String, nullable=True)  # ex. « DC-RF-01 v04 du 05/08/2026 »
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


class Document(Base):
    """SA-42 : un document officiel déposé (fichier + informations).

    Le fichier est stocké sur disque (settings.DOCUMENTS_DIR) sous un nom tiré de son empreinte SHA-256 :
    deux dépôts du même fichier sont refusés, et une modification du fichier se voit au changement d'empreinte.
    """
    __tablename__ = "documents"
    __table_args__ = (
        CheckConstraint(valeurs_autorisees("etablissement", ETABLISSEMENTS), name="ck_documents_etablissement"),
        CheckConstraint(valeurs_autorisees("type_document", TYPES_DOCUMENT), name="ck_documents_type"),
        CheckConstraint(valeurs_autorisees("statut", STATUTS_DOCUMENT), name="ck_documents_statut"),
        CheckConstraint(valeurs_autorisees("statut_indexation", STATUTS_INDEXATION), name="ck_documents_statut_indexation"),
        CheckConstraint("taille_octets > 0", name="ck_documents_taille"),
        CheckConstraint("version >= 1", name="ck_documents_version"),
    )
    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    # Informations décrivant le document
    etablissement: Mapped[str] = mapped_column(String, index=True)
    titre: Mapped[str] = mapped_column(String)
    type_document: Mapped[str] = mapped_column(String)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    formation_id: Mapped[int | None] = mapped_column(
        ForeignKey("formations.id", ondelete="SET NULL"), nullable=True, index=True
    )
    url_source: Mapped[str | None] = mapped_column(String, nullable=True)  # adresse officielle du fichier
    page_origine: Mapped[str | None] = mapped_column(String, nullable=True)  # page du site qui le présente
    # Fichier
    nom_fichier: Mapped[str] = mapped_column(String)  # nom d'origine, rendu au téléchargement
    chemin_fichier: Mapped[str] = mapped_column(String)  # relatif à DOCUMENTS_DIR
    type_mime: Mapped[str] = mapped_column(String)
    taille_octets: Mapped[int] = mapped_column(Integer)
    hash_fichier: Mapped[str] = mapped_column(String(64), unique=True)  # SHA-256
    version: Mapped[int] = mapped_column(Integer, default=1, server_default="1")
    # Cycle de vie
    statut: Mapped[str] = mapped_column(String, default="BROUILLON", server_default="BROUILLON")
    statut_indexation: Mapped[str] = mapped_column(String, default="EN_ATTENTE", server_default="EN_ATTENTE")
    message_erreur: Mapped[str | None] = mapped_column(Text, nullable=True)  # dernière erreur de traitement
    contenu_texte: Mapped[str | None] = mapped_column(Text, nullable=True)  # rempli par l'extraction (SA-44)
    depose_par: Mapped[str | None] = mapped_column(ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    date_creation: Mapped[datetime] = mapped_column(DateTime, default=now)
    date_mise_a_jour: Mapped[datetime] = mapped_column(DateTime, default=now)
    date_publication: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)
    formation: Mapped["Formation | None"] = relationship()
    chunks: Mapped[list["Chunk"]] = relationship(back_populates="document", cascade="all, delete-orphan")


class Chunk(Base):
    """Un morceau de texte et son vecteur, utilisé pour la recherche du RAG.

    Il provient soit d'une page web, soit d'un document officiel (exactement l'un des deux).
    """
    __tablename__ = "chunks"
    __table_args__ = (
        CheckConstraint("(page_id IS NULL) <> (document_id IS NULL)", name="ck_chunks_une_seule_origine"),
        CheckConstraint(valeurs_autorisees("categorie", CATEGORIES_CHUNK), name="ck_chunks_categorie"),
        CheckConstraint(valeurs_autorisees("etablissement", ETABLISSEMENTS), name="ck_chunks_etablissement"),
        CheckConstraint("page_fin IS NULL OR page_fin >= page_debut", name="ck_chunks_pages"),
        UniqueConstraint("page_id", "ordre", name="uq_chunks_page_ordre"),
        UniqueConstraint("document_id", "ordre", name="uq_chunks_document_ordre"),
        Index(
            "ix_chunks_embedding_hnsw",
            "embedding",
            postgresql_using="hnsw",
            postgresql_with={"m": 16, "ef_construction": 64},
            postgresql_ops={"embedding": "vector_cosine_ops"},
        ),
    )
    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    page_id: Mapped[int | None] = mapped_column(ForeignKey("pages_web.id", ondelete="CASCADE"), nullable=True)
    document_id: Mapped[int | None] = mapped_column(
        ForeignKey("documents.id", ondelete="CASCADE"), nullable=True, index=True
    )
    ordre: Mapped[int] = mapped_column(Integer)  # position du morceau dans la page ou le document
    categorie: Mapped[str] = mapped_column(String, default="AUTRE", server_default="AUTRE", index=True)  # SA-45
    # SA-46 : copiés de l'origine à l'indexation, pour filtrer et citer sans jointure
    etablissement: Mapped[str] = mapped_column(String, index=True)
    page_debut: Mapped[int | None] = mapped_column(Integer, nullable=True)  # pages du PDF (None : page web)
    page_fin: Mapped[int | None] = mapped_column(Integer, nullable=True)
    contenu: Mapped[str] = mapped_column(Text)  # en-tête de contexte + texte : c'est ce qui est vectorisé
    nb_tokens: Mapped[int | None] = mapped_column(Integer, nullable=True)
    embedding: Mapped[list[float] | None] = mapped_column(Vector(EMBEDDING_DIM), nullable=True)
    date_creation: Mapped[datetime] = mapped_column(DateTime, default=now)
    page: Mapped["PageWeb | None"] = relationship(back_populates="chunks")
    document: Mapped["Document | None"] = relationship(back_populates="chunks")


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
