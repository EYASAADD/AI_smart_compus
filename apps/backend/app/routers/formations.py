from typing import Literal

from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database import get_db
from app.errors import ApiError
from pydantic import BaseModel
from app.models.models import Condition, Formation, Tarif, User, now
from app.schemas.formation import ConditionOut, FormationOut, TarifOut
from app.security import require_roles

class FormationUpdate(BaseModel):
    nom: str | None = None
    description: str | None = None
    etablissement: Literal["IIT", "ISB"] | None = None
    niveau: str | None = None
    duree: str | None = None
    modalite: str | None = None
    actif: bool | None = None

# Consultation publique et connectée des formations
router = APIRouter(
    prefix="/formations",
    tags=["Formations"],
)


def get_formation_or_404(formation_id: int, db: Session) -> Formation:
    formation = db.get(Formation, formation_id)
    if formation is None:
        raise ApiError(404, "INTROUVABLE", "Formation introuvable.")
    return formation


@router.get("", response_model=list[FormationOut])
def lister_formations(etablissement: str | None = None, db: Session = Depends(get_db)):
    # Les formations désactivées (ex. anciennes données de test) ne sont pas listées.
    requete = select(Formation).where(Formation.actif.is_(True)).order_by(Formation.id)
    if etablissement:
        requete = requete.where(Formation.etablissement == etablissement.upper())
    return db.scalars(requete).all()


@router.get("/{formation_id}", response_model=FormationOut)
def voir_formation(formation_id: int, db: Session = Depends(get_db)):
    return get_formation_or_404(formation_id, db)


@router.get("/{formation_id}/conditions", response_model=list[ConditionOut])
def conditions_formation(formation_id: int, db: Session = Depends(get_db)):
    get_formation_or_404(formation_id, db)
    return db.scalars(select(Condition).where(Condition.formation_id == formation_id).order_by(Condition.id)).all()


@router.get("/{formation_id}/tarifs", response_model=list[TarifOut])
def tarifs_formation(formation_id: int, db: Session = Depends(get_db)):
    get_formation_or_404(formation_id, db)
    requete = select(Tarif).where(Tarif.formation_id == formation_id)
    return db.scalars(
        requete.order_by(Tarif.annee_universitaire, Tarif.public, Tarif.langue, Tarif.profil, Tarif.annee_etude, Tarif.id)
    ).all()


@router.put("/{formation_id}", response_model=FormationOut)
@router.patch("/{formation_id}", response_model=FormationOut)
def modifier_formation(
    formation_id: int,
    data: FormationUpdate,
    user: User = Depends(require_roles(["ADMINISTRATEUR", "RESPONSABLE_ACADEMIQUE"])),
    db: Session = Depends(get_db),
):
    formation = get_formation_or_404(formation_id, db)
    champs = data.model_dump(exclude_unset=True)
    for k, v in champs.items():
        if hasattr(formation, k) and v is not None:
            setattr(formation, k, v)
    formation.date_mise_a_jour = now()
    db.commit()
    db.refresh(formation)
    return formation