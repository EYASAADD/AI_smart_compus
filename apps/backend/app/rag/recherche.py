"""SA-46 : recherche dans la base vectorielle (pgvector).

Point d'entrée pour l'assistant (SA-30 / SA-54) :
    rechercher_passages(question, etablissement, k=5, categorie=None)

Ne renvoie QUE des passages autorisés, même si un morceau interdit était resté en base (double sécurité :
l'indexation les retire déjà) :
- du même établissement que la question (jamais d'ISB pour une question sur l'IIT, et inversement) ;
- d'un document PUBLIE (pas de brouillon ni d'archive), vérifié sur le document lui-même ;
- d'une page web non SUPPRIMEE et non exclue (data/rag_sources.json), d'un site du même établissement.

La question est vectorisée par le MÊME encodeur que les morceaux (encodeur_par_defaut) : changer de modèle
d'embedding ne demande que de réindexer (python indexer.py --forcer).

Index HNSW : avec un filtre, pgvector (>= 0.8) poursuit le parcours de l'index jusqu'à trouver k passages
autorisés (hnsw.iterative_scan) au lieu d'en renvoyer moins.
"""
from dataclasses import dataclass

from sqlalchemy import or_, select, text
from sqlalchemy.orm import Session

from app.database import SessionLocal
from app.models.models import Chunk, Document, PageWeb, SourceWeb
from app.rag.embeddings import Encodeur, encodeur_par_defaut
from app.rag.indexation import lire_pages_exclues

K_MAX = 20


@dataclass
class Passage:
    texte: str  # en-tête de contexte + texte du morceau
    titre: str | None  # titre du document ou de la page
    source: str | None  # URL de la page, ou adresse officielle du document (None : document fourni en interne)
    page_debut: int | None  # pages du PDF (None : page web)
    page_fin: int | None
    categorie: str
    etablissement: str
    similarite: float  # cosinus entre la question et le passage : 1 = identique, 0 = sans rapport
    document_id: int | None
    page_id: int | None
    chunk_id: int


def requete_passages(vecteur: list[float], etablissement: str, k: int, categorie: str | None, exclues: set[str]):
    """Requête SQL des k passages autorisés les plus proches (séparée pour pouvoir l'inspecter avec EXPLAIN).

    Les autorisations sont des sous-requêtes (pas des jointures) : PostgreSQL peut ainsi parcourir l'index
    HNSW directement sur `chunks` dans l'ordre de distance et filtrer chaque candidat au passage.
    """
    distance = Chunk.embedding.cosine_distance(vecteur)
    documents_autorises = select(Document.id).where(
        Document.statut == "PUBLIE", Document.etablissement == etablissement
    )
    pages_autorisees = (
        select(PageWeb.id)
        .join(SourceWeb, PageWeb.source_id == SourceWeb.id)
        .where(
            PageWeb.statut != "SUPPRIMEE",
            PageWeb.url.not_in(sorted(exclues)),
            SourceWeb.etablissement == etablissement,
        )
    )
    requete = (
        select(Chunk, distance.label("distance"))
        .where(
            Chunk.etablissement == etablissement,
            Chunk.embedding.is_not(None),
            or_(Chunk.document_id.in_(documents_autorises), Chunk.page_id.in_(pages_autorisees)),
        )
        .order_by(distance)
        .limit(k)
    )
    if categorie is not None:
        requete = requete.where(Chunk.categorie == categorie)
    return requete


def rechercher_passages(
    question: str,
    etablissement: str,
    k: int = 5,
    categorie: str | None = None,
    db: Session | None = None,
    encodeur: Encodeur | None = None,
    exclues: set[str] | None = None,
) -> list[Passage]:
    """Les k passages autorisés les plus proches de la question, du plus proche au moins proche."""
    if etablissement not in ("IIT", "ISB"):
        raise ValueError(f"Établissement inconnu : {etablissement!r}")
    if not question or not question.strip():
        return []
    k = max(1, min(k, K_MAX))
    encodeur = encodeur or encodeur_par_defaut()
    exclues = lire_pages_exclues() if exclues is None else exclues
    vecteur = encodeur.question(question.strip())

    session = db or SessionLocal()
    try:
        if session.get_bind().dialect.name == "postgresql":
            session.execute(text("SET LOCAL hnsw.iterative_scan = relaxed_order"))
        lignes = session.execute(requete_passages(vecteur, etablissement, k, categorie, exclues)).all()
        # relaxed_order : l'ordre renvoyé par l'index peut être légèrement approximatif -> tri final exact
        lignes = sorted(lignes, key=lambda ligne: ligne.distance)
        passages = []
        for chunk, distance in lignes:
            document, page = chunk.document, chunk.page  # au plus K_MAX lectures, par clé primaire
            passages.append(Passage(
                texte=chunk.contenu,
                titre=document.titre if document else page.titre,
                source=document.url_source if document else page.url,
                page_debut=chunk.page_debut,
                page_fin=chunk.page_fin,
                categorie=chunk.categorie,
                etablissement=chunk.etablissement,
                similarite=round(1 - distance, 4),
                document_id=chunk.document_id,
                page_id=chunk.page_id,
                chunk_id=chunk.id,
            ))
        return passages
    finally:
        if db is None:  # session fournie par l'appelant : on ne la ferme pas et on n'annule rien
            session.close()  # (SET LOCAL s'arrête de lui-même à la fin de sa transaction)
