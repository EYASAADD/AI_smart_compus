"""SA-45 : découpe les textes extraits (SA-44) et enregistre les morceaux et leurs vecteurs dans `chunks`.

À traiter :
- documents PUBLIE en statut_indexation EN_ATTENTE dont le texte est extrait (un document en ERREUR
  d'extraction est laissé tel quel : on ne masque pas l'erreur) ;
- pages web ACTIVE ou ERREUR (une panne garde son texte : SA-50) qui n'ont pas encore de morceaux.
SA-44 supprime les morceaux d'un texte modifié : relancer l'indexation ne retraite donc que ce qui a changé.
Avec forcer=True, tout est réindexé (changement de modèle d'embedding ou des règles de découpage).

Chaque document ou page est traité dans sa propre transaction : jamais de morceaux à moitié écrits.
Les morceaux qui ne doivent plus servir (document non publié, page supprimée ou exclue) sont retirés.
SA-46 : chaque morceau porte aussi son établissement et ses pages, pour filtrer et citer la source.
"""
from sqlalchemy import delete, exists, select
from sqlalchemy.orm import Session

from app.models.models import CATEGORIES_CHUNK, Chunk, Document, PageWeb
from app.rag.decoupage import decouper
from app.rag.embeddings import Encodeur
from app.rag.textes import lire_config


# --------------------------------------------------------------------------- catégories des pages
def categorie_page(url: str, categories: dict[str, str]) -> str | None:
    """URL exacte, sinon le plus long préfixe terminé par « * ». None : page non classée."""
    if url in categories:
        return categories[url]
    prefixes = [cle for cle in categories if cle.endswith("*") and url.startswith(cle[:-1])]
    return categories[max(prefixes, key=len)] if prefixes else None


def lire_categories_pages() -> dict[str, str]:
    categories = {k: v for k, v in lire_config().get("categories_pages", {}).items() if not k.startswith("_")}
    inconnues = {v for v in categories.values() if v not in CATEGORIES_CHUNK}
    if inconnues:
        raise ValueError(f"Catégories inconnues dans rag_sources.json : {', '.join(sorted(inconnues))}")
    return categories


def lire_pages_exclues() -> set[str]:
    """Pages écartées du RAG par décision d'équipe (data/rag_sources.json, « pages_exclues »)."""
    return {p["url"] for p in lire_config().get("pages_exclues", [])}


# --------------------------------------------------------------------------- écriture des morceaux
def _ecrire(db: Session, encodeur: Encodeur, origine: dict, etablissement: str, categorie: str, morceaux) -> int:
    vecteurs = encodeur.passages([m.contenu for m in morceaux]) if morceaux else []
    for ordre, (morceau, vecteur) in enumerate(zip(morceaux, vecteurs, strict=True)):
        db.add(
            Chunk(
                **origine,
                ordre=ordre,
                etablissement=etablissement,
                categorie=categorie,
                page_debut=morceau.pages[0] if morceau.pages else None,
                page_fin=morceau.pages[-1] if morceau.pages else None,
                contenu=morceau.contenu,
                nb_tokens=encodeur.nb_tokens(morceau.contenu),
                embedding=vecteur,
            )
        )
    return len(morceaux)


def indexer_document(db: Session, document: Document, encodeur: Encodeur) -> int:
    """Remplace les morceaux du document. Renvoie leur nombre. Une erreur du modèle n'est pas rattrapée ici."""
    try:
        db.execute(delete(Chunk).where(Chunk.document_id == document.id))
        morceaux = decouper(document.contenu_texte, document.etablissement, document.type_document, document.titre)
        nombre = _ecrire(
            db, encodeur, {"document_id": document.id}, document.etablissement, document.type_document, morceaux
        )
        document.statut_indexation = "INDEXE"
        db.commit()
        return nombre
    except Exception:
        db.rollback()
        raise


def indexer_page(db: Session, page: PageWeb, categorie: str, encodeur: Encodeur) -> int:
    try:
        db.execute(delete(Chunk).where(Chunk.page_id == page.id))
        morceaux = decouper(page.contenu_texte, page.source.etablissement, categorie, page.titre)
        nombre = _ecrire(db, encodeur, {"page_id": page.id}, page.source.etablissement, categorie, morceaux)
        db.commit()
        return nombre
    except Exception:
        db.rollback()
        raise


# --------------------------------------------------------------------------- passage complet
def retirer_morceaux_perimes(db: Session, exclues: set[str] | None = None) -> int:
    """Morceaux de documents non publiés, de pages supprimées ou exclues : l'assistant ne doit plus les utiliser."""
    exclues = lire_pages_exclues() if exclues is None else exclues
    resultat = db.execute(
        delete(Chunk).where(
            Chunk.document_id.in_(select(Document.id).where(Document.statut != "PUBLIE"))
            | Chunk.page_id.in_(select(PageWeb.id).where((PageWeb.statut == "SUPPRIMEE") | PageWeb.url.in_(sorted(exclues))))
        )
    )
    db.commit()
    return resultat.rowcount


def indexer_documents(
    db: Session, encodeur: Encodeur, forcer: bool = False, ids: list[int] | None = None
) -> dict[str, int]:
    """ids : limiter à ces documents (tests, ou réindexation d'un seul document)."""
    bilan = {"documents indexés": 0, "morceaux": 0, "sans texte extrait": 0, "en erreur": 0}
    requete = select(Document).where(Document.statut == "PUBLIE").order_by(Document.id)
    if ids is not None:
        requete = requete.where(Document.id.in_(ids))
    if not forcer:
        requete = requete.where(Document.statut_indexation != "INDEXE")
    for document in db.scalars(requete).all():
        if document.statut_indexation == "ERREUR":  # erreur d'extraction (SA-44) : à corriger d'abord ;
            bilan["en erreur"] += 1  # ses anciens morceaux sont conservés (SA-50)
            continue
        if document.contenu_texte is None:  # extraction pas faite : extraire_textes.py d'abord
            bilan["sans texte extrait"] += 1
            continue
        bilan["morceaux"] += indexer_document(db, document, encodeur)
        bilan["documents indexés"] += 1
    return bilan


def indexer_pages(
    db: Session,
    encodeur: Encodeur,
    forcer: bool = False,
    categories: dict[str, str] | None = None,
    source_id: int | None = None,
    exclues: set[str] | None = None,
) -> tuple[dict[str, int], list[str]]:
    """Renvoie (bilan, URL des pages non classées dans rag_sources.json : rangées en AUTRE).

    source_id : limiter aux pages d'un site (tests, ou réindexation d'un seul site).
    Les pages exclues dans rag_sources.json (ex. /mastere/) ne sont jamais indexées.
    """
    categories = lire_categories_pages() if categories is None else categories
    exclues = lire_pages_exclues() if exclues is None else exclues
    bilan = {"pages indexées": 0, "morceaux": 0, "pages trop courtes": 0}
    non_classees: list[str] = []
    requete = (
        select(PageWeb)
        .where(PageWeb.statut != "SUPPRIMEE", PageWeb.contenu_texte.is_not(None), PageWeb.url.not_in(sorted(exclues)))
        .order_by(PageWeb.id)
    )
    if source_id is not None:
        requete = requete.where(PageWeb.source_id == source_id)
    if not forcer:
        requete = requete.where(~exists().where(Chunk.page_id == PageWeb.id))
    for page in db.scalars(requete).all():
        categorie = categorie_page(page.url, categories)
        if categorie is None:
            non_classees.append(page.url)
            categorie = "AUTRE"
        nombre = indexer_page(db, page, categorie, encodeur)
        if nombre:
            bilan["pages indexées"] += 1
            bilan["morceaux"] += nombre
        else:
            bilan["pages trop courtes"] += 1
    return bilan, non_classees
