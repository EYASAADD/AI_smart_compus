from fastapi import APIRouter, Depends, Response
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database import get_db
from app.errors import ApiError
from app.models.models import User
from app.schemas.auth import LoginIn, RegisterIn, TokenOut, UserOut
from app.security import create_access_token, get_current_user, hash_password, verify_password

router = APIRouter(prefix="/auth", tags=["Auth"])


@router.post("/register", response_model=UserOut, status_code=201)
def register(data: RegisterIn, db: Session = Depends(get_db)):
    email = data.email.lower()
    if db.scalar(select(User).where(User.email == email)):
        raise ApiError(409, "CONFLIT", "Cet email est déjà utilisé.")
    user = User(email=email, mot_de_passe_hash=hash_password(data.password), role="CANDIDAT")
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


@router.post("/login", response_model=TokenOut)
def login(data: LoginIn, db: Session = Depends(get_db)):
    user = db.scalar(select(User).where(User.email == data.email.lower()))
    if user is None or not verify_password(data.password, user.mot_de_passe_hash):
        raise ApiError(401, "NON_AUTHENTIFIE", "Email ou mot de passe incorrect.")
    if not user.actif:
        raise ApiError(403, "COMPTE_DESACTIVE", "Ce compte a été désactivé.")
    return TokenOut(accessToken=create_access_token(user), user=user)


@router.post("/logout", status_code=204)
def logout(user: User = Depends(get_current_user)):
    return Response(status_code=204)