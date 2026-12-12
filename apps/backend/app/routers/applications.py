from datetime import timezone

from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.orm import Session, object_session

from app.database import get_db
from app.errors import ApiError
from app.models.models import Application, Consent, Formation, Interview, ProfilCandidat, User
from app.schemas.application import (
    ApplicationCreate,
    ApplicationOut,
    ApplicationUpdate,
    ConsentIn,
    ConsentOut,
)
from app.security import get_current_user, require_roles

router = APIRouter(prefix="/applications", tags=["Candidatures"])

# Une candidature clôturée ne peut plus être modifiée.
STATUTS_CLOTURES = ("ACCEPTEE", "REFUSEE")


def en_utc(dt):
    """La base renvoie des dates sans fuseau : on les marque UTC (affichées avec un Z)."""
    return dt.replace(tzinfo=timezone.utc) if dt.tzinfo is None else dt


def to_out(a: Application) -> ApplicationOut:
    db = object_session(a)
    interview_id = db.scalar(select(Interview.id).where(Interview.application_id == a.id).limit(1))
    return ApplicationOut(
        id=a.id,
        formationId=a.formation_id,
        statut=a.statut,
        dateCreation=en_utc(a.date_creation),
        nom=a.nom,
        prenom=a.prenom,
        telephone=a.telephone,
        niveauScolaire=a.niveau_scolaire,
        projetProfessionnel=a.projet_professionnel,
        interviewId=interview_id,
    )


CHAMPS_PROFIL = {"nom": "nom", "prenom": "prenom", "telephone": "telephone", "niveauScolaire": "niveau_scolaire"}


def enregistrer_profil(db: Session, user: User, champs: dict) -> None:
    """Garde le profil du candidat à jour avec les dernières informations qu'il a saisies."""
    valeurs = {col: champs[cle] for cle, col in CHAMPS_PROFIL.items() if champs.get(cle) is not None}
    if not valeurs:
        return
    profil = db.scalar(select(ProfilCandidat).where(ProfilCandidat.user_id == user.id))
    if profil is None:
        profil = ProfilCandidat(user_id=user.id)
        db.add(profil)
    for colonne, valeur in valeurs.items():
        setattr(profil, colonne, valeur)


def get_application_or_404(application_id: str, db: Session) -> Application:
    application = db.get(Application, application_id)
    if application is None:
        raise ApiError(404, "INTROUVABLE", "Candidature introuvable.")
    return application


def refuser():
    return ApiError(403, "ACCES_REFUSE", "Vous n'avez pas accès à cette candidature.")


def verifier_lecture(user: User, application: Application, db: Session):
    """Règles d'accès du PDF : propriétaire, périmètre, dossiers affectés, global, technique."""
    if user.role == "CANDIDAT":
        autorise = application.user_id == user.id
    elif user.role in ("DIRECTION", "ADMINISTRATEUR"):
        autorise = True
    elif user.role == "RESPONSABLE_ACADEMIQUE":
        formation = db.get(Formation, application.formation_id)
        autorise = formation is not None and formation.etablissement == user.etablissement
    elif user.role == "RESPONSABLE_ENTRETIEN":
        affecte = db.scalar(
            select(Interview.id).where(
                Interview.application_id == application.id,
                Interview.responsable_id == user.id,
            )
        )
        autorise = affecte is not None
    else:
        autorise = False
    if not autorise:
        raise refuser()


def verifier_proprietaire(user: User, application: Application):
    if application.user_id != user.id:
        raise refuser()


@router.get("", response_model=list[ApplicationOut])
def lister_candidatures(
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Liste selon le rôle : le candidat voit les siennes, les responsables leur périmètre."""
    requete = select(Application).order_by(Application.date_creation.desc())
    if user.role == "CANDIDAT":
        requete = requete.where(Application.user_id == user.id)
    elif user.role in ("DIRECTION", "ADMINISTRATEUR"):
        pass  # accès global
    elif user.role == "RESPONSABLE_ACADEMIQUE":
        requete = requete.where(
            Application.formation_id.in_(
                select(Formation.id).where(Formation.etablissement == user.etablissement)
            )
        )
    elif user.role == "RESPONSABLE_ENTRETIEN":
        requete = requete.where(
            Application.id.in_(
                select(Interview.application_id).where(Interview.responsable_id == user.id)
            )
        )
    else:
        raise refuser()
    return [to_out(a) for a in db.scalars(requete).all()]


@router.post("", response_model=ApplicationOut, status_code=201)
def creer_candidature(
    data: ApplicationCreate,
    user: User = Depends(require_roles(["CANDIDAT"])),
    db: Session = Depends(get_db),
):
    if db.get(Formation, data.formationId) is None:
        raise ApiError(404, "INTROUVABLE", "Formation introuvable.")
    existe = db.scalar(
        select(Application.id).where(
            Application.user_id == user.id,
            Application.formation_id == data.formationId,
        )
    )
    if existe:
        raise ApiError(409, "CONFLIT", "Vous avez déjà une candidature pour cette formation.")
    application = Application(
        user_id=user.id,
        formation_id=data.formationId,
        nom=data.nom,
        prenom=data.prenom,
        telephone=data.telephone,
        niveau_scolaire=data.niveauScolaire,
        projet_professionnel=data.projetProfessionnel,
    )
    db.add(application)
    enregistrer_profil(db, user, data.model_dump())
    db.commit()
    db.refresh(application)
    return to_out(application)


@router.get("/{application_id}", response_model=ApplicationOut)
def voir_candidature(
    application_id: str,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    application = get_application_or_404(application_id, db)
    verifier_lecture(user, application, db)
    return to_out(application)


@router.patch("/{application_id}", response_model=ApplicationOut)
def modifier_candidature(
    application_id: str,
    data: ApplicationUpdate,
    user: User = Depends(require_roles(["CANDIDAT"])),
    db: Session = Depends(get_db),
):
    application = get_application_or_404(application_id, db)
    verifier_proprietaire(user, application)
    if application.statut in STATUTS_CLOTURES:
        raise ApiError(409, "CONFLIT", "Cette candidature est clôturée.")

    champs = data.model_dump(exclude_unset=True)
    if "formationId" in champs:
        if champs["formationId"] is None or db.get(Formation, champs["formationId"]) is None:
            raise ApiError(404, "INTROUVABLE", "Formation introuvable.")
        doublon = db.scalar(
            select(Application.id).where(
                Application.user_id == user.id,
                Application.formation_id == champs["formationId"],
                Application.id != application.id,
            )
        )
        if doublon:
            raise ApiError(409, "CONFLIT", "Vous avez déjà une candidature pour cette formation.")
        application.formation_id = champs["formationId"]
    correspondance = {
        "nom": "nom",
        "prenom": "prenom",
        "telephone": "telephone",
        "niveauScolaire": "niveau_scolaire",
        "projetProfessionnel": "projet_professionnel",
    }
    for cle_json, colonne in correspondance.items():
        if cle_json in champs:
            setattr(application, colonne, champs[cle_json])
    enregistrer_profil(db, user, champs)
    db.commit()
    db.refresh(application)
    return to_out(application)


@router.post("/{application_id}/consent", response_model=ConsentOut, status_code=201)
def enregistrer_consentement(
    application_id: str,
    data: ConsentIn = ConsentIn(accepte=True),
    user: User = Depends(require_roles(["CANDIDAT"])),
    db: Session = Depends(get_db),
):
    application = get_application_or_404(application_id, db)
    verifier_proprietaire(user, application)
    consentement = Consent(application_id=application.id, accepte=data.accepte)
    db.add(consentement)
    db.commit()
    db.refresh(consentement)
    return ConsentOut(
        applicationId=application.id,
        accepte=consentement.accepte,
        date=en_utc(consentement.date),
    )
