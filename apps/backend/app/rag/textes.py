"""SA-44 : remplit le texte des documents publiés (documents.contenu_texte) et des pages du site
officiel (pages_web), à partir des fonctions de app/rag/extraction.py.

Quand un texte change, ses anciens morceaux indexés (chunks) sont supprimés : il devra être réindexé
(SA-45 / SA-46). Une page inaccessible n'est jamais vidée : elle passe en ERREUR et garde son texte (SA-50).
"""
import hashlib
import json
import time
import urllib.error
import urllib.request
from collections.abc import Callable
from pathlib import Path

from sqlalchemy import delete, select
from sqlalchemy.orm import Session

from app import documents as stockage
from app.models.models import Chunk, Document, PageWeb, SourceWeb, Synchronisation, now
from app.rag.extraction import (
    ExtractionErreur,
    extraire_fichier,
    extraire_html,
    lignes_repetees,
    liens_du_site,
    masquer_coordonnees_bancaires,
)

CONFIG_SOURCES = Path(__file__).resolve().parents[2] / "data" / "rag_sources.json"
NAVIGATEUR = "Mozilla/5.0 (compatible; SmartCampusBot/0.1; base de connaissances admissions)"
PAUSE_ENTRE_PAGES = 0.5  # secondes : on ne surcharge pas le site de l'établissement


def empreinte(texte: str) -> str:
    return hashlib.sha256(texte.encode("utf-8")).hexdigest()


# --------------------------------------------------------------------------- documents
def extraire_document(db: Session, document: Document) -> str:
    """Extrait le texte d'un document. Renvoie « ajouté », « modifié », « inchangé » ou « erreur »."""
    try:
        contenu = stockage.chemin_absolu(document.chemin_fichier).read_bytes()
        texte, pages_vides = extraire_fichier(contenu, document.type_mime)
    except (ExtractionErreur, OSError) as erreur:
        document.statut_indexation = "ERREUR"
        document.message_erreur = f"Extraction du texte : {erreur}"
        db.commit()
        return "erreur"

    avertissement = None
    if pages_vides:
        liste = ", ".join(str(p) for p in pages_vides)
        avertissement = f"Pages sans texte (images ?) : {liste}. Leur contenu n'est pas utilisé par l'assistant."

    if texte == document.contenu_texte:
        resultat = "inchangé"
        if document.statut_indexation == "ERREUR":  # une erreur précédente est résolue
            document.statut_indexation = "EN_ATTENTE"
    else:
        resultat = "ajouté" if document.contenu_texte is None else "modifié"
        document.contenu_texte = texte
        db.execute(delete(Chunk).where(Chunk.document_id == document.id))  # à réindexer
        document.statut_indexation = "EN_ATTENTE"
    document.message_erreur = avertissement
    db.commit()
    return resultat


def extraire_documents_publies(db: Session) -> dict[str, int]:
    bilan = {"ajouté": 0, "modifié": 0, "inchangé": 0, "erreur": 0}
    for document in db.scalars(select(Document).where(Document.statut == "PUBLIE").order_by(Document.id)).all():
        bilan[extraire_document(db, document)] += 1
    return bilan


# --------------------------------------------------------------------------- pages web
def telecharger_page(url: str) -> str:
    requete = urllib.request.Request(url, headers={"User-Agent": NAVIGATEUR})
    with urllib.request.urlopen(requete, timeout=30) as reponse:
        return reponse.read().decode(reponse.headers.get_content_charset() or "utf-8", errors="replace")


def lire_config() -> dict:
    return json.loads(CONFIG_SOURCES.read_text(encoding="utf-8"))


def obtenir_source(db: Session, etablissement: str, nom: str, url_base: str) -> SourceWeb:
    source = db.scalar(select(SourceWeb).where(SourceWeb.url_base == url_base))
    if source is None:
        source = SourceWeb(etablissement=etablissement, nom=nom, url_base=url_base)
        db.add(source)
        db.commit()
    return source


def collecter_site(
    db: Session,
    etablissement: str,
    nom: str,
    url_base: str,
    pages_exclues: set[str],
    telecharger: Callable[[str], str] = telecharger_page,
    pause: float = PAUSE_ENTRE_PAGES,
) -> Synchronisation:
    """Collecte les pages liées depuis l'accueil du site (le menu officiel) et met à jour pages_web."""
    source = obtenir_source(db, etablissement, nom, url_base)
    journal = Synchronisation(source_id=source.id, debut=now())
    db.add(journal)
    db.commit()

    try:
        accueil = telecharger(url_base)
    except (urllib.error.URLError, OSError) as erreur:
        journal.statut, journal.fin = "ECHOUEE", now()
        journal.message_erreur = f"Accueil inaccessible ({url_base}) : {erreur}. Aucune page modifiée."
        db.commit()
        return journal

    urls = [url_base] + [u for u in liens_du_site(accueil, url_base) if u != url_base]
    urls = [u for u in urls if u not in pages_exclues]

    # 1. Téléchargement et extraction
    extraites: dict[str, tuple[str | None, list[str]]] = {}
    erreurs: dict[str, str] = {}
    for url in urls:
        try:
            html = accueil if url == url_base else telecharger(url)
            extraites[url] = extraire_html(html)
        except (urllib.error.URLError, OSError) as erreur:
            erreurs[url] = str(erreur)
        if url != url_base and pause:
            time.sleep(pause)

    # 2. Lignes communes à presque toutes les pages (adresse, copyright, bandeau cookies) : retirées
    communes = lignes_repetees([lignes for _, lignes in extraites.values()], seuil=0.5)

    # 3. Mise à jour de pages_web
    for url, (titre, lignes) in extraites.items():
        texte = masquer_coordonnees_bancaires("\n".join(l for l in lignes if l not in communes)).strip()
        hash_texte = empreinte(texte)
        page = db.scalar(select(PageWeb).where(PageWeb.url == url))
        if page is None:
            page = PageWeb(source_id=source.id, url=url)
            db.add(page)
            journal.pages_ajoutees += 1
            page.date_modification = now()
        elif page.hash_contenu != hash_texte:
            journal.pages_modifiees += 1
            page.date_modification = now()
            db.execute(delete(Chunk).where(Chunk.page_id == page.id))  # à réindexer
        else:
            journal.pages_inchangees += 1
        page.titre, page.contenu_texte, page.hash_contenu = titre, texte, hash_texte
        page.statut, page.date_collecte = "ACTIVE", now()

    for url, message in erreurs.items():
        page = db.scalar(select(PageWeb).where(PageWeb.url == url))
        if page is not None:
            page.statut = "ERREUR"  # le texte précédent est conservé
            page.date_collecte = now()

    journal.statut, journal.fin = "REUSSIE", now()
    if erreurs:
        journal.message_erreur = "Pages inaccessibles : " + "; ".join(f"{u} ({m})" for u, m in erreurs.items())
    db.commit()
    return journal
