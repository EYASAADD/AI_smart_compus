"""SA-42 : enregistrement des documents officiels (fichier sur disque + informations en base).

Utilisé par l'API (routers/documents.py) et par le script import_documents.py.

Stockage : DOCUMENTS_DIR/<établissement>/<2 premiers caractères du hash>/<hash SHA-256><extension>
- le nom sur disque ne dépend jamais du nom envoyé par l'utilisateur (pas de chemin piégé) ;
- un même fichier ne peut être enregistré qu'une fois (empreinte unique en base) ;
- un fichier remplacé change d'empreinte : c'est ce qui signalera au RAG qu'il faut le réindexer (SA-48).
"""
import hashlib
import os
from pathlib import Path

from sqlalchemy import delete, select
from sqlalchemy.orm import Session

from app.config import settings
from app.errors import ApiError
from app.models.models import Chunk, Document, Formation, now

# Formats acceptés : extension -> (type MIME, signature attendue au début du fichier)
FORMATS: dict[str, tuple[str, bytes | None]] = {
    ".pdf": ("application/pdf", b"%PDF"),
    ".docx": ("application/vnd.openxmlformats-officedocument.wordprocessingml.document", b"PK\x03\x04"),
    ".txt": ("text/plain", None),
    ".md": ("text/markdown", None),
}


def taille_max_octets() -> int:
    return settings.DOCUMENTS_TAILLE_MAX_MO * 1024 * 1024


def racine() -> Path:
    return Path(settings.DOCUMENTS_DIR)


def chemin_absolu(chemin_relatif: str) -> Path:
    chemin = (racine() / chemin_relatif).resolve()
    if racine().resolve() not in chemin.parents:
        raise ApiError(400, "CHEMIN_INVALIDE", "Chemin de fichier invalide.")
    return chemin


def verifier_fichier(nom_fichier: str, contenu: bytes) -> tuple[str, str]:
    """Contrôle le format et la taille ; renvoie (extension, type MIME)."""
    extension = Path(nom_fichier or "").suffix.lower()
    if extension not in FORMATS:
        formats = ", ".join(sorted(FORMATS))
        raise ApiError(422, "FORMAT_NON_SUPPORTE", f"Format non supporté. Formats acceptés : {formats}.")
    if not contenu:
        raise ApiError(422, "FICHIER_VIDE", "Le fichier est vide.")
    if len(contenu) > taille_max_octets():
        raise ApiError(413, "FICHIER_TROP_VOLUMINEUX", f"Le fichier dépasse {settings.DOCUMENTS_TAILLE_MAX_MO} Mo.")
    type_mime, signature = FORMATS[extension]
    if signature is not None and not contenu.startswith(signature):
        raise ApiError(422, "FICHIER_INVALIDE", f"Le contenu ne correspond pas à un fichier {extension}.")
    if signature is None:
        try:
            contenu.decode("utf-8")
        except UnicodeDecodeError:
            raise ApiError(422, "FICHIER_INVALIDE", "Les fichiers texte doivent être encodés en UTF-8.")
    return extension, type_mime


def empreinte(contenu: bytes) -> str:
    return hashlib.sha256(contenu).hexdigest()


def stocker(etablissement: str, contenu: bytes, hash_fichier: str, extension: str) -> str:
    """Écrit le fichier (de façon atomique) et renvoie son chemin relatif."""
    relatif = f"{etablissement}/{hash_fichier[:2]}/{hash_fichier}{extension}"
    cible = chemin_absolu(relatif)
    cible.parent.mkdir(parents=True, exist_ok=True)
    if not cible.exists():
        temporaire = cible.with_suffix(cible.suffix + ".tmp")
        temporaire.write_bytes(contenu)
        os.replace(temporaire, cible)
    return relatif


def supprimer_fichier(chemin_relatif: str) -> None:
    chemin_absolu(chemin_relatif).unlink(missing_ok=True)


def refuser_doublon(db: Session, hash_fichier: str, sauf_id: int | None = None) -> None:
    existant = db.scalar(select(Document).where(Document.hash_fichier == hash_fichier))
    if existant is not None and existant.id != sauf_id:
        raise ApiError(
            409, "DOCUMENT_EXISTANT", f"Ce fichier est déjà enregistré (document n° {existant.id} : « {existant.titre} »)."
        )


def verifier_formation(db: Session, formation_id: int | None, etablissement: str) -> None:
    if formation_id is None:
        return
    formation = db.get(Formation, formation_id)
    if formation is None:
        raise ApiError(422, "FORMATION_INTROUVABLE", "La formation indiquée n'existe pas.")
    if formation.etablissement != etablissement:
        raise ApiError(422, "FORMATION_AUTRE_ETABLISSEMENT", "La formation n'appartient pas à cet établissement.")


def retirer_du_rag(db: Session, document: Document) -> None:
    """Supprime les morceaux indexés : le document devra être (ré)indexé avant d'être utilisé."""
    db.execute(delete(Chunk).where(Chunk.document_id == document.id))
    document.statut_indexation = "EN_ATTENTE"
    document.message_erreur = None


def enregistrer_document(
    db: Session,
    *,
    contenu: bytes,
    nom_fichier: str,
    etablissement: str,
    titre: str,
    type_document: str,
    description: str | None = None,
    formation_id: int | None = None,
    url_source: str | None = None,
    page_origine: str | None = None,
    publier: bool = False,
    depose_par: str | None = None,
) -> Document:
    extension, type_mime = verifier_fichier(nom_fichier, contenu)
    hash_fichier = empreinte(contenu)
    refuser_doublon(db, hash_fichier)
    verifier_formation(db, formation_id, etablissement)

    chemin = stocker(etablissement, contenu, hash_fichier, extension)
    maintenant = now()
    document = Document(
        etablissement=etablissement,
        titre=titre.strip(),
        type_document=type_document,
        description=description,
        formation_id=formation_id,
        url_source=url_source,
        page_origine=page_origine,
        nom_fichier=Path(nom_fichier).name,
        chemin_fichier=chemin,
        type_mime=type_mime,
        taille_octets=len(contenu),
        hash_fichier=hash_fichier,
        statut="PUBLIE" if publier else "BROUILLON",
        date_publication=maintenant if publier else None,
        depose_par=depose_par,
        date_creation=maintenant,
        date_mise_a_jour=maintenant,
    )
    db.add(document)
    try:
        db.commit()
    except Exception:
        db.rollback()
        supprimer_fichier(chemin)
        raise
    db.refresh(document)
    return document


def remplacer_fichier(db: Session, document: Document, contenu: bytes, nom_fichier: str) -> Document:
    """Nouvelle version du fichier : les informations sont conservées, l'indexation est à refaire."""
    extension, type_mime = verifier_fichier(nom_fichier, contenu)
    hash_fichier = empreinte(contenu)
    if hash_fichier == document.hash_fichier:
        return document  # même fichier : rien ne change
    refuser_doublon(db, hash_fichier, sauf_id=document.id)

    ancien_chemin = document.chemin_fichier
    nouveau_chemin = stocker(document.etablissement, contenu, hash_fichier, extension)
    document.nom_fichier = Path(nom_fichier).name
    document.chemin_fichier = nouveau_chemin
    document.type_mime = type_mime
    document.taille_octets = len(contenu)
    document.hash_fichier = hash_fichier
    document.version += 1
    document.contenu_texte = None
    document.date_mise_a_jour = now()
    retirer_du_rag(db, document)
    try:
        db.commit()
    except Exception:
        db.rollback()
        supprimer_fichier(nouveau_chemin)
        raise
    supprimer_fichier(ancien_chemin)
    db.refresh(document)
    return document
