from typing import Literal

from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.orm import Session
from app.database import get_db
from app.errors import ApiError
from app.models.models import User
from app.schemas.auth import UserOut
from app.security import require_roles, hash_password
from pydantic import BaseModel, Field

EMAIL_PATTERN = r"^[^\@\s]+@[^\@\s]+\.[^\@\s]+$"


Role = Literal["CANDIDAT", "RESPONSABLE_ACADEMIQUE", "RESPONSABLE_ENTRETIEN", "DIRECTION", "ADMINISTRATEUR"]
Etablissement = Literal["IIT", "ISB"]


class UserCreate(BaseModel):
    email: str = Field(pattern=EMAIL_PATTERN)
    password: str = Field(min_length=8, max_length=72)
    role: Role = "CANDIDAT"
    etablissement: Etablissement | None = None


class UserUpdate(BaseModel):
    role: Role | None = None
    etablissement: Etablissement | None = None
    actif: bool | None = None  # False = compte désactivé (connexion refusée)


router = APIRouter(prefix="/users", tags=["Utilisateurs"])


@router.get("", response_model=list[UserOut])
def lister_utilisateurs(
    user: User = Depends(require_roles(["ADMINISTRATEUR", "DIRECTION"])),
    db: Session = Depends(get_db),
):
    return db.scalars(select(User).order_by(User.date_creation.desc())).all()


@router.post("", response_model=UserOut, status_code=201)
def creer_utilisateur(
    data: UserCreate,
    user: User = Depends(require_roles(["ADMINISTRATEUR"])),
    db: Session = Depends(get_db),
):
    email = data.email.lower()
    if db.scalar(select(User).where(User.email == email)):
        raise ApiError(409, "CONFLIT", "Cet email est déjà utilisé.")
    new_user = User(
        email=email,
        mot_de_passe_hash=hash_password(data.password),
        role=data.role,
        etablissement=data.etablissement
    )
    db.add(new_user)
    db.commit()
    db.refresh(new_user)
    return new_user


@router.patch("/{user_id}", response_model=UserOut)
def modifier_utilisateur(
    user_id: str,
    data: UserUpdate,
    current_user: User = Depends(require_roles(["ADMINISTRATEUR"])),
    db: Session = Depends(get_db),
):
    target = db.get(User, user_id)
    if target is None:
        raise ApiError(404, "INTROUVABLE", "Utilisateur introuvable.")
    champs = data.model_dump(exclude_unset=True)
    for k, v in champs.items():
        if hasattr(target, k):
            setattr(target, k, v)
    db.commit()
    db.refresh(target)
    return target


@router.delete("/{user_id}", status_code=204)
def supprimer_utilisateur(
    user_id: str,
    current_user: User = Depends(require_roles(["ADMINISTRATEUR"])),
    db: Session = Depends(get_db),
):
    target = db.get(User, user_id)
    if target is None:
        raise ApiError(404, "INTROUVABLE", "Utilisateur introuvable.")
    db.delete(target)
    db.commit()
