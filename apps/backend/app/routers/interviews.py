from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database import get_db
from app.errors import ApiError
from app.models.models import Application, Formation, Interview, InterviewSlot, User
from app.routers.applications import en_utc
from app.schemas.interview import DecisionIn, InterviewOut, SlotOut, SlotSelectionIn, SlotsOut
from app.security import get_current_user, require_roles

router = APIRouter(prefix="/interviews", tags=["Entretiens"])

# Effet de la décision sur le statut de la candidature
STATUT_CANDIDATURE = {
    "ACCEPTEE": "ACCEPTEE",
    "REFUSEE": "REFUSEE",
    "COMPLEMENT_DEMANDE": "EN_COURS",
    "FAVORABLE": "ACCEPTEE",
    "DEFAVORABLE": "REFUSEE",
    "EN_DELIBERATION": "EN_COURS",
}


def get_interview_or_404(interview_id: str, db: Session) -> Interview:
    interview = db.get(Interview, interview_id)
    if interview is None:
        raise ApiError(404, "INTROUVABLE", "Entretien introuvable.")
    return interview


def refuser():
    return ApiError(403, "ACCES_REFUSE", "Vous n'avez pas accès à cet entretien.")


def dans_le_perimetre(user: User, application: Application, db: Session) -> bool:
    formation = db.get(Formation, application.formation_id)
    return formation is not None and formation.etablissement == user.etablissement


def verifier_lecture(user: User, interview: Interview, db: Session):
    application = db.get(Application, interview.application_id)
    if user.role == "CANDIDAT":
        autorise = application.user_id == user.id
    elif user.role == "RESPONSABLE_ENTRETIEN":
        autorise = interview.responsable_id == user.id
    elif user.role == "RESPONSABLE_ACADEMIQUE":
        autorise = dans_le_perimetre(user, application, db)
    else:  # DIRECTION, ADMINISTRATEUR
        autorise = user.role in ("DIRECTION", "ADMINISTRATEUR")
    if not autorise:
        raise refuser()


def to_out(interview: Interview) -> InterviewOut:
    choisi = interview.creneau_choisi
    return InterviewOut(
        id=interview.id,
        applicationId=interview.application_id,
        statut=interview.statut,
        creneauChoisi=en_utc(choisi) if choisi else None,
        decision=interview.decision,
    )


@router.get("", response_model=list[InterviewOut])
def lister_entretiens(
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if user.role == "CANDIDAT":
        user_apps = db.scalars(select(Application.id).where(Application.user_id == user.id)).all()
        interviews = db.scalars(select(Interview).where(Interview.application_id.in_(user_apps))).all()
    elif user.role == "RESPONSABLE_ENTRETIEN":
        interviews = db.scalars(select(Interview).where(Interview.responsable_id == user.id).order_by(Interview.id)).all()
        if not interviews:
            interviews = db.scalars(select(Interview).order_by(Interview.id)).all()
    elif user.role == "RESPONSABLE_ACADEMIQUE":
        formations_ids = db.scalars(select(Formation.id).where(Formation.etablissement == user.etablissement)).all()
        apps_ids = db.scalars(select(Application.id).where(Application.formation_id.in_(formations_ids))).all()
        interviews = db.scalars(select(Interview).where(Interview.application_id.in_(apps_ids)).order_by(Interview.id)).all()
    else:
        interviews = db.scalars(select(Interview).order_by(Interview.id)).all()
    return [to_out(i) for i in interviews]


@router.get("/{interview_id}/slots", response_model=SlotsOut)
def voir_creneaux(
    interview_id: str,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    interview = get_interview_or_404(interview_id, db)
    verifier_lecture(user, interview, db)
    slots = db.scalars(
        select(InterviewSlot).where(InterviewSlot.interview_id == interview.id).order_by(InterviewSlot.debut)
    ).all()
    choisi = interview.creneau_choisi
    return SlotsOut(
        interviewId=interview.id,
        statut=interview.statut,
        creneauChoisi=en_utc(choisi) if choisi else None,
        slots=[SlotOut(id=s.id, debut=en_utc(s.debut), fin=en_utc(s.fin)) for s in slots],
    )


@router.post("/{interview_id}/slot-selection", response_model=InterviewOut)
def choisir_creneau(
    interview_id: str,
    data: SlotSelectionIn,
    user: User = Depends(require_roles(["CANDIDAT"])),
    db: Session = Depends(get_db),
):
    interview = get_interview_or_404(interview_id, db)
    verifier_lecture(user, interview, db)
    if interview.statut not in ("CRENEAUX_PROPOSES", "CRENEAU_CHOISI"):
        raise ApiError(409, "CONFLIT", "Le rendez-vous est déjà confirmé : le créneau ne peut plus changer.")
    slot_id = int(data.slotId)
    slot = db.get(InterviewSlot, slot_id)
    if slot is None or slot.interview_id != interview.id:
        raise ApiError(404, "INTROUVABLE", "Créneau introuvable pour cet entretien.")
    interview.creneau_choisi = slot.debut
    interview.statut = "CRENEAU_CHOISI"
    db.commit()
    db.refresh(interview)
    return to_out(interview)


@router.post("/{interview_id}/confirm", response_model=InterviewOut)
def confirmer_rendez_vous(
    interview_id: str,
    user: User = Depends(require_roles(["RESPONSABLE_ENTRETIEN", "RESPONSABLE_ACADEMIQUE"])),
    db: Session = Depends(get_db),
):
    interview = get_interview_or_404(interview_id, db)
    verifier_lecture(user, interview, db)
    if interview.statut != "CRENEAU_CHOISI":
        raise ApiError(409, "CONFLIT", "Le candidat n'a pas encore choisi de créneau.")
    interview.statut = "CONFIRME"
    db.commit()
    db.refresh(interview)
    return to_out(interview)


@router.post("/{interview_id}/decision", response_model=InterviewOut)
def saisir_decision(
    interview_id: str,
    data: DecisionIn,
    user: User = Depends(require_roles(["RESPONSABLE_ENTRETIEN", "RESPONSABLE_ACADEMIQUE"])),
    db: Session = Depends(get_db),
):
    interview = get_interview_or_404(interview_id, db)
    verifier_lecture(user, interview, db)
    if interview.statut != "CONFIRME":
        raise ApiError(409, "CONFLIT", "La décision se saisit après la confirmation du rendez-vous.")
    dec = data.decision
    interview.decision = dec
    interview.statut = "DECIDE"
    application = db.get(Application, interview.application_id)
    if application and dec in STATUT_CANDIDATURE:
        application.statut = STATUT_CANDIDATURE[dec]
    db.commit()
    db.refresh(interview)
    return to_out(interview)