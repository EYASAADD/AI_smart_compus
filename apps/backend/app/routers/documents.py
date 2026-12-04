"""SA-41 : API de gestion des documents officiels.

Réservée au personnel. Cycle de vie : BROUILLON -> PUBLIE -> ARCHIVE (-> PUBLIE à nouveau).
Seuls les documents PUBLIE seront indexés et utilisés par l'assistant (SA-44 à SA-50).
"""
from fastapi import APIRouter, Depends, File, Form, Response, UploadFile
from fastapi.responses import FileResponse
from sqlalchemy import select
from sqlalchemy.orm import Session

from app import documents as service
from app.database import get_db
from app.errors import ApiError
from app.models.models import TYPES_DOCUMENT, Document, User, now
from app.schemas.document import DocumentOut, DocumentUpdate, Etablissement, TypeDocument
from app.security import require_roles

GESTION = ["ADMINISTRATEUR", "RESPONSABLE_ACADEMIQUE"]
LECTURE = GESTION + ["DIRECTION"]

router = APIRouter(prefix="/documents", tags=["Documents officiels"])


def get_document_or_404(document_id: int, db: Session) -> Document:
    document = db.get(Document, document_id)
    if document is None:
        raise ApiError(404, "INTROUVABLE", "Document introuvable.")
    return document


def lire(fichier: UploadFile) -> bytes:
    # On lit au plus « taille max + 1 » octets : suffisant pour refuser un fichier trop gros.
    return fichier.file.read(service.taille_max_octets() + 1)


@router.get("/types", response_model=list[str])
def types_document(user: User = Depends(require_roles(LECTURE))):
    return list(TYPES_DOCUMENT)


@router.post("", response_model=DocumentOut, status_code=201)
def deposer_document(
    fichier: UploadFile = File(...),
    titre: str = Form(..., min_length=1),
    etablissement: Etablissement = Form(...),
    type_document: TypeDocument = Form(...),
    description: str | None = Form(None),
    formation_id: int | None = Form(None),
    url_source: str | None = Form(None),
    page_origine: str | None = Form(None),
    publier: bool = Form(False),
    user: User = Depends(require_roles(GESTION)),
    db: Session = Depends(get_db),
):
    return service.enregistrer_document(
        db,
        contenu=lire(fichier),
        nom_fichier=fichier.filename or "",
        etablissement=etablissement,
        titre=titre,
        type_document=type_document,
        description=description,
        formation_id=formation_id,
        url_source=url_source,
        page_origine=page_origine,
        publier=publier,
        depose_par=user.id,
    )


@router.get("", response_model=list[DocumentOut])
def lister_documents(
    etablissement: Etablissement | None = None,
    type_document: TypeDocument | None = None,
    statut: str | None = None,
    formation_id: int | None = None,
    user: User = Depends(require_roles(LECTURE)),
    db: Session = Depends(get_db),
):
    requete = select(Document).order_by(Document.etablissement, Document.type_document, Document.id)
    if etablissement:
        requete = requete.where(Document.etablissement == etablissement)
    if type_document:
        requete = requete.where(Document.type_document == type_document)
    if statut:
        requete = requete.where(Document.statut == statut.upper())
    if formation_id is not None:
        requete = requete.where(Document.formation_id == formation_id)
    return db.scalars(requete).all()


@router.get("/{document_id}", response_model=DocumentOut)
def voir_document(document_id: int, user: User = Depends(require_roles(LECTURE)), db: Session = Depends(get_db)):
    return get_document_or_404(document_id, db)


@router.get("/{document_id}/fichier")
def telecharger_fichier(document_id: int, user: User = Depends(require_roles(LECTURE)), db: Session = Depends(get_db)):
    document = get_document_or_404(document_id, db)
    chemin = service.chemin_absolu(document.chemin_fichier)
    if not chemin.is_file():
        raise ApiError(404, "FICHIER_INTROUVABLE", "Le fichier de ce document est introuvable sur le serveur.")
    return FileResponse(chemin, media_type=document.type_mime, filename=document.nom_fichier)


@router.patch("/{document_id}", response_model=DocumentOut)
def modifier_document(
    document_id: int,
    data: DocumentUpdate,
    user: User = Depends(require_roles(GESTION)),
    db: Session = Depends(get_db),
):
    document = get_document_or_404(document_id, db)
    champs = data.model_dump(exclude_unset=True)
    if "formationId" in champs:
        service.verifier_formation(db, champs["formationId"], document.etablissement)
    colonnes = {
        "titre": "titre",
        "typeDocument": "type_document",
        "description": "description",
        "formationId": "formation_id",
        "urlSource": "url_source",
        "pageOrigine": "page_origine",
    }
    for champ, valeur in champs.items():
        if champ in ("titre", "typeDocument") and valeur is None:
            continue  # champs obligatoires : null = pas de changement
        setattr(document, colonnes[champ], valeur.strip() if champ == "titre" else valeur)
    document.date_mise_a_jour = now()
    db.commit()
    db.refresh(document)
    return document


@router.put("/{document_id}/fichier", response_model=DocumentOut)
def remplacer_fichier(
    document_id: int,
    fichier: UploadFile = File(...),
    user: User = Depends(require_roles(GESTION)),
    db: Session = Depends(get_db),
):
    document = get_document_or_404(document_id, db)
    return service.remplacer_fichier(db, document, lire(fichier), fichier.filename or "")


@router.post("/{document_id}/publier", response_model=DocumentOut)
def publier_document(document_id: int, user: User = Depends(require_roles(GESTION)), db: Session = Depends(get_db)):
    document = get_document_or_404(document_id, db)
    if document.statut != "PUBLIE":
        document.statut = "PUBLIE"
        document.date_publication = now()
        document.date_mise_a_jour = now()
        if document.statut_indexation != "INDEXE":
            document.statut_indexation = "EN_ATTENTE"
        db.commit()
        db.refresh(document)
    return document


@router.post("/{document_id}/archiver", response_model=DocumentOut)
def archiver_document(document_id: int, user: User = Depends(require_roles(GESTION)), db: Session = Depends(get_db)):
    """Retire le document de l'assistant (ses morceaux indexés sont supprimés) sans effacer le fichier."""
    document = get_document_or_404(document_id, db)
    if document.statut != "ARCHIVE":
        document.statut = "ARCHIVE"
        document.date_mise_a_jour = now()
        service.retirer_du_rag(db, document)
        db.commit()
        db.refresh(document)
    return document


@router.delete("/{document_id}", status_code=204)
def supprimer_document(document_id: int, user: User = Depends(require_roles(GESTION)), db: Session = Depends(get_db)):
    document = get_document_or_404(document_id, db)
    if document.statut == "PUBLIE":
        raise ApiError(409, "DOCUMENT_PUBLIE", "Archivez d'abord ce document : il est utilisé par l'assistant.")
    chemin = document.chemin_fichier
    db.delete(document)
    db.commit()
    service.supprimer_fichier(chemin)
    return Response(status_code=204)
